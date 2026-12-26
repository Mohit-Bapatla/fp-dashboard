// Controlled A/B. Each pass rolls back both its statistics and its write probe.
// Accept only a pristine lab or all three statistics from the same migration.
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { recommendationCandidateSql } from "@/lib/matching/recommendation-candidates";
import { getRecommendationProfile } from "@/lib/matching/recommendation-profile";
import {
  recommendationSections,
  type Section,
} from "@/lib/matching/recommendations";
import {
  directoryFromSql,
  directoryOrderSql,
  directoryRankSql,
  preparedDirectoryWhereSql,
} from "@/lib/public/directory-sql";
import {
  publicOpportunitySortOptions,
  type PublicOpportunityQuery,
} from "@/lib/public/opportunities";
import { requireMatchLab } from "./match-lab";

type TestCase = { name: string; statement: Prisma.Sql; ordered: boolean };
type Plan = Record<string, unknown> & { Plans?: Plan[] };
type RecordPlan = { "QUERY PLAN": [{ Plan: Plan; "Execution Time": number }] };
function median(values: number[]) {
  return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
}
function walks(plan: Plan): string[] {
  const walk =
    plan["Relation Name"] === "Opportunity"
      ? [String(plan["Index Name"] ?? plan["Node Type"])]
      : [];
  return [...walk, ...(plan.Plans ?? []).flatMap(walks)];
}
async function addStatistics(tx: Prisma.TransactionClient) {
  await tx.$executeRaw`CREATE STATISTICS "Opportunity_match_cost_stat" ON (lower(btrim(coalesce("paidStatus",'')))) FROM "Opportunity"`;
  await tx.$executeRaw`CREATE STATISTICS "Opportunity_match_remote_stat" ON (lower(btrim("remoteType"))) FROM "Opportunity"`;
  await tx.$executeRaw`CREATE STATISTICS "Opportunity_match_state_stat" ON (lower(btrim(state))) FROM "Opportunity"`;
}
async function compare(size: number, cases: TestCase[]) {
  const baseline = new Map<string, string[]>();
  const rollback = new Error("Intentional rollback");
  const [prior] = await prisma.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS n FROM pg_statistic_ext WHERE stxname IN
      ('Opportunity_match_cost_stat','Opportunity_match_remote_stat','Opportunity_match_state_stat')`;
  assert([0, 3].includes(prior.n));
  const order = process.argv.includes("--reverse")
    ? [true, false]
    : [false, true];
  if (process.argv.includes("--maintenance")) {
    try {
      await prisma.$transaction(
        async (tx) => {
          await tx.$executeRaw`SET LOCAL lock_timeout = '3s'`;
          if (prior.n === 3)
            await tx.$executeRaw`DROP STATISTICS "Opportunity_match_cost_stat","Opportunity_match_remote_stat","Opportunity_match_state_stat"`;
          await tx.$executeRaw`ANALYZE "Opportunity"`;
          for (let i = 0; i < 8; i++) {
            for (const statistics of i % 2 ? [true, false] : [false, true]) {
              await tx.$executeRaw`SAVEPOINT measure`;
              if (statistics) {
                await addStatistics(tx);
              }
              const start = performance.now();
              await tx.$executeRaw`ANALYZE "Opportunity"`;
              const analyzeMs = performance.now() - start;
              console.log(JSON.stringify({ size, i, statistics, analyzeMs }));
              await tx.$executeRaw`ROLLBACK TO SAVEPOINT measure`;
            }
          }
          throw rollback;
        },
        { timeout: 60000 },
      );
    } catch (error) {
      if (error !== rollback) throw error;
    }
    return;
  }
  for (const statistics of order) {
    try {
      await prisma.$transaction(
        async (tx) => {
          await tx.$executeRaw`SET LOCAL lock_timeout = '3s'`;
          if (!statistics && prior.n === 3) {
            await tx.$executeRaw`DROP STATISTICS "Opportunity_match_cost_stat","Opportunity_match_remote_stat","Opportunity_match_state_stat"`;
          }
          if (statistics && prior.n === 0) {
            await addStatistics(tx);
          }
          const analyze: number[] = [];
          for (let i = 0; i < 4; i++) {
            const started = performance.now();
            await tx.$executeRaw`ANALYZE "Opportunity"`;
            if (i) analyze.push(performance.now() - started);
          }
          const [bytes] = await tx.$queryRaw<
            Array<{ n: number; collected: number }>
          >`
       SELECT count(*)::int AS collected, coalesce(sum(pg_column_size(d)),0)::int AS n
        FROM pg_statistic_ext e JOIN pg_statistic_ext_data d ON e.oid=d.stxoid
        WHERE e.stxname IN ('Opportunity_match_cost_stat','Opportunity_match_remote_stat','Opportunity_match_state_stat')`;
          assert.equal(bytes.collected, statistics ? 3 : 0);
          for (const { name, statement, ordered } of cases) {
            const ids = (await tx.$queryRaw<{ id: string }[]>(statement)).map(
              ({ id }) => id,
            );
            if (!ordered) ids.sort();
            if (baseline.has(name))
              assert.deepEqual(ids, baseline.get(name), name);
            else baseline.set(name, ids);
            const observations = [];
            for (let i = 0; i < 3; i++) {
              const [result] = await tx.$queryRaw<RecordPlan[]>(
                Prisma.sql`EXPLAIN (ANALYZE,BUFFERS,TIMING OFF,FORMAT JSON) ${statement}`,
              );
              const plan = result["QUERY PLAN"][0];
              observations.push({
                executionMs: plan["Execution Time"],
                hits: Number(plan.Plan["Shared Hit Blocks"]),
                reads: Number(plan.Plan["Shared Read Blocks"]),
                tempWrites: Number(plan.Plan["Temp Written Blocks"]),
                walks: walks(plan.Plan),
              });
            }
            observations.sort((a, b) => a.executionMs - b.executionMs);
            console.log(
              JSON.stringify({
                size,
                statistics,
                name,
                rows: ids.length,
                ...observations[1],
              }),
            );
          }
          const insert: number[] = [],
            update: number[] = [];
          for (let i = 0; i < 4; i++) {
            await tx.$executeRaw`SAVEPOINT measure`;
            const start = performance.now();
            const written = await tx.$executeRaw`
         INSERT INTO "Opportunity" (id,"organizationId",title,description,type,specialty,"paidStatus","remoteType",state,
             "verificationStatus",status,"publishedAt","updatedAt")
         SELECT 'trial-write-'||x.id,x."organizationId",x.title,x.description,x.type,x.specialty,x."paidStatus",x."remoteType",x.state,
             'VERIFIED','PUBLISHED',x."publishedAt",now()
          FROM "Opportunity" x ORDER BY x.id LIMIT 250`;
            const middle = performance.now();
            const changed = await tx.$executeRaw`
         UPDATE "Opportunity" SET "paidStatus"='Stipend',"remoteType"='Remote',state='TX'
          WHERE id LIKE 'trial-write-%'`;
            const end = performance.now();
            assert.equal(written, 250);
            assert.equal(changed, written);
            if (i) {
              insert.push(middle - start);
              update.push(end - middle);
            }
            await tx.$executeRaw`ROLLBACK TO SAVEPOINT measure`;
          }
          console.log(
            JSON.stringify({
              size,
              statistics,
              statsBytes: bytes.n,
              analyzeMs: median(analyze),
              writes: 250,
              insertMs: median(insert),
              updateMs: median(update),
            }),
          );
          throw rollback;
        },
        { timeout: 100000 },
      );
    } catch (error) {
      if (error !== rollback) throw error;
    }
    const [end] = await prisma.$queryRaw<{ held: number; n: number }[]>`
      SELECT (SELECT count(*)::int FROM pg_statistic_ext WHERE stxname IN
       ('Opportunity_match_cost_stat','Opportunity_match_remote_stat','Opportunity_match_state_stat')) AS held,
             (SELECT count(*)::int FROM "Opportunity") AS n`;
    assert.deepEqual(end, { held: prior.n, n: size });
  }
}
async function main() {
  const { size, profile } = await requireMatchLab();
  const now = new Date();
  const learner = await getRecommendationProfile(profile.id);
  assert(learner);
  const cases: TestCase[] = [];
  for (const section of Object.keys(recommendationSections) as Section[]) {
    const statement = recommendationCandidateSql({
      studentProfileId: profile.id,
      profile: learner,
      now,
      section,
    });
    if (statement)
      cases.push({ name: "section-" + section, statement, ordered: false });
  }
  const filters: Record<string, PublicOpportunityQuery> = {
    broad: {},
    paid: { paidStatus: "Paid" },
    remote: { remoteType: "Remote" },
    narrow: {
      type: "RESEARCH",
      specialty: "Cardiology",
      paidStatus: "Paid",
      remoteType: "Remote",
    },
    absent: {
      type: "RESEARCH",
      specialty: "No matching specialty",
      paidStatus: "Free",
    },
  };
  for (const [label, input] of Object.entries(filters)) {
    for (const sort of publicOpportunitySortOptions) {
      const q = sort === "relevance" ? "research" : undefined;
      const where = await preparedDirectoryWhereSql({ ...input, q }, now);
      for (const reverse of [false, true]) {
        const rank = q
          ? Prisma.sql`${directoryRankSql(q)} ${reverse ? Prisma.sql`ASC` : Prisma.sql`DESC`},`
          : Prisma.empty;
        const statement = Prisma.sql`SELECT o.id ${directoryFromSql} WHERE ${where}
         ORDER BY ${rank} ${directoryOrderSql(sort, reverse)} LIMIT 12`;
        cases.push({
          name: [label, sort, reverse ? "reverse" : "forward"].join("-"),
          statement,
          ordered: true,
        });
      }
    }
  }
  await compare(size, cases);
}
main().finally(() => prisma.$disconnect());
