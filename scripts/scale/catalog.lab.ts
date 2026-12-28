import { expect, test } from "vitest";
import { appendFileSync } from "node:fs";
import { prisma } from "@/lib/db/prisma";
import {
  getPublicOpportunityFilterOptions as facets,
  getPublicOpportunityPage as page,
  getFeaturedPublicOpportunities as featured,
  getPublicOpportunity as detail,
} from "@/lib/public/opportunities";
import { sitemapResponse } from "@/lib/public/search-xml";
import { inventory } from "@/lib/discovery";
import { getImpactMetrics } from "@/lib/analytics/impact-metrics";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { createHash } from "node:crypto";
test("profile the actual application readers against a socket-only synthetic catalog", async () => {
  const env = process.env;
  const size = Number(env.PGDATABASE?.replace("fp_scale_", ""));
  expect([1000, 10000, 25000, 50000, 100000, 250000]).toContain(size);
  expect(env.DATABASE_URL).toBe(
    "postgresql://fp_lab@localhost:58417/fp_scale_" +
      size +
      "?host=" +
      process.cwd() +
      "/.scale/sock",
  );
  const identity =
    await prisma.$queryRaw`select current_user as role,current_database() as db, current_setting('data_directory') as path, inet_server_addr() is null as local`;
  expect(identity).toEqual([
    {
      role: "fp_lab",
      db: env.PGDATABASE,
      path: process.cwd() + "/.scale/pg",
      local: true,
    },
  ]);
  expect(await prisma.opportunity.count()).toBe(size);
  const label = env.LAB_LABEL || "before";
  expect(label).toMatch(/^[a-z0-9-]+$/);
  const save = (data: object) =>
    appendFileSync(
      ".scale/" + label + "-" + size + ".jsonl",
      JSON.stringify({ size, label, ...data }) + "\n",
    );
  const visible = await prisma.opportunity.count({
    where: studentDirectoryOpportunityWhere(),
  });
  save({
    visible,
    storage:
      await prisma.$queryRaw`select pg_database_size(current_database())::float8 as database, pg_total_relation_size('"Opportunity"')::float8 as listings, pg_indexes_size('"Opportunity"')::float8 as indexes`,
  });
  const listings = async () => {
    const r = await sitemapResponse("opportunities-1.xml");
    expect(r.status).toBe(200);
    return await r.text();
  };
  const workloads: Record<string, () => Promise<unknown>> = {
    default: () => page(),
    deep: () => page({ page: 500 }),
    last: () => page({ page: 99999 }),
    deadline: () => page({ sort: "deadline" }),
    verified: () => page({ sort: "recently-verified" }),
    combined: () =>
      page({ grade: "HS_11", type: "RESEARCH", paidStatus: "Paid" }),
    search: () => page({ q: "research" }),
    specialty: () => page({ q: "neuroscience" }),
    miss: () => page({ q: "n0matchesRare" }),
    sentence: () => page({ q: "Paid summer medical internships in Texas" }),
    typo: () => page({ q: "neuroscince" }),
    international: () => page({ q: "Montréal" }),
    facets,
    featured: () => featured(6),
    detail: () => detail("lab-12"),
    saved: () =>
      prisma.savedOpportunity.findMany({
        where: { studentProfileId: "profile-1", dismissedAt: null },
        take: 20,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: {
          opportunity: { select: { title: true, id: true, deadline: true } },
        },
      }),
    admin: () =>
      prisma.opportunity.findMany({
        where: { visibility: "PUBLIC_DIRECTORY" },
        take: 20,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: {
          id: true,
          title: true,
          status: true,
          organization: { select: { name: true } },
        },
      }),
    impact: () => getImpactMetrics("all"),
    sitemap: listings,
    collections: () => inventory(),
  };
  for (const [name, run] of Object.entries(workloads)) {
    if (env.LAB_ONLY && !env.LAB_ONLY.split(",").includes(name)) continue;
    const n = Number(env.LAB_N || 20),
      times: number[] = [];
    const cpu = process.cpuUsage();
    let bytes = 0,
      first = 0,
      total: number | null = null,
      digest = "";
    for (let i = 0; i <= n; i++) {
      const t = performance.now(),
        value = await run(),
        ms = performance.now() - t;
      if (i === 0) {
        first = ms;
        const json = JSON.stringify(value);
        bytes = Buffer.byteLength(json);
        const res = value as Awaited<ReturnType<typeof page>>;
        if (res?.opportunities) {
          total = res.totalCount;
          expect(res.opportunities.length).toBeLessThanOrEqual(12);
          if (name === "default") expect(total).toBe(visible);
          digest = createHash("sha256")
            .update(JSON.stringify(res.opportunities.map((x) => x.id)))
            .digest("hex")
            .slice(0, 16);
        }
        if (name === "detail") expect(value).toBeTruthy();
      } else times.push(ms);
    }
    const elapsed = process.cpuUsage(cpu);
    times.sort((a, b) => a - b);
    const p = (q: number) => +times[Math.ceil(q * n) - 1].toFixed(2);
    const record = {
      name,
      n,
      first: +first.toFixed(2),
      p50: p(0.5),
      p95: p(0.95),
      p99: p(0.99),
      bytes,
      total,
      digest,
      cpuMs: (elapsed.user + elapsed.system) / 1000,
      rss: process.memoryUsage().rss,
      ms: times,
    };
    save(record);
    console.log(size, name, record.p50, record.p95, record.total);
  }
  await prisma.$disconnect();
});
