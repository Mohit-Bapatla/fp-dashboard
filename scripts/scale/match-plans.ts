// Parameter values and rendered conditions stay out of the report.
import assert from "node:assert/strict";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { eligibilitySql } from "@/lib/matching/eligibility-sql";
import { preferredFitProbe } from "@/lib/matching/fit-sql";
import { recommendationCandidateSql } from "@/lib/matching/recommendation-candidates";
import { getRecommendationProfile } from "@/lib/matching/recommendation-profile";
import {
  recommendationSections,
  type Section,
} from "@/lib/matching/recommendations";
import {
  getCompleteSpecialties,
  getPublicOpportunityFilterOptions,
} from "@/lib/public/directory-facets";
import { visibleSql } from "@/lib/public/directory-sql";
import { directoryCandidatesSql } from "@/lib/student/directory-page";
import { getDirectoryFilters } from "@/lib/student/opportunity-filters";
import { requireMatchLab } from "./match-lab";

type Plan = Record<string, unknown> & { Plans?: Plan[] };
type RecordPlan = {
  "QUERY PLAN": [
    { Plan: Plan; "Execution Time": number; "Planning Time": number },
  ];
};
const selected = [
  "Node Type",
  "Join Type",
  "Index Name",
  "Relation Name",
  "Plan Rows",
  "Actual Rows",
  "Actual Loops",
  "Rows Removed by Filter",
  "Rows Removed by Index Recheck",
  "Rows Removed by Join Filter",
  "Sort Method",
  "Sort Space Used",
  "Sort Space Type",
  "Shared Hit Blocks",
  "Shared Read Blocks",
  "Temp Read Blocks",
  "Temp Written Blocks",
  "Peak Memory Usage",
];
function redact(plan: Plan): Plan {
  const out = Object.fromEntries(
    selected.filter((key) => key in plan).map((key) => [key, plan[key]]),
  );
  return { ...out, ...(plan.Plans ? { Plans: plan.Plans.map(redact) } : {}) };
}
async function main() {
  const { size, profile } = await requireMatchLab();
  const now = new Date();
  async function report(name: string, stmt: Prisma.Sql) {
    const [result] = await prisma.$queryRaw<RecordPlan[]>(
      Prisma.sql`EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) ${stmt}`,
    );
    const plan = result["QUERY PLAN"][0];
    console.log(
      JSON.stringify({
        size,
        name,
        planMs: plan["Planning Time"],
        executionMs: plan["Execution Time"],
        plan: redact(plan.Plan),
      }),
    );
  }
  const learner = await getRecommendationProfile(profile.id);
  assert(learner);
  for (const section of Object.keys(recommendationSections) as Section[]) {
    const statement = recommendationCandidateSql({
      studentProfileId: profile.id,
      profile: learner,
      now,
      section,
    });
    if (statement) await report(section, statement);
  }
  const options = await getPublicOpportunityFilterOptions();
  const filters = getDirectoryFilters({ sort: "best-fit" }, options, "student");
  const base = { profile, filters, resume: null, offset: 0 };
  const where = visibleSql(now);
  const probe = preferredFitProbe(
    profile,
    null,
    await getCompleteSpecialties(),
  );
  if (probe) {
    await report(
      "preferredFitProbe",
      directoryCandidatesSql({
        ...base,
        filters: { ...filters, eligibility: "STRONG_MATCH" },
        where: Prisma.sql`(${where}) AND ${eligibilitySql(profile, "STRONG_MATCH")} AND ${probe.where}`,
      }),
    );
  }
  await report("completeFit", directoryCandidatesSql({ ...base, where }));
}
main().finally(() => prisma.$disconnect());
