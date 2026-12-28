// Read-only. Run in the disconnected lab with the reference exported by
// docs/matching-algorithm.md. Fail before importing an unrecognized reference.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { prisma } from "@/lib/db/prisma";
import {
  eligibilityRankSql,
  eligibilitySql,
} from "@/lib/matching/eligibility-sql";
import { visibleEligibilityCounts } from "@/lib/matching/eligibility-groups";
import { getRecommendationProfile } from "@/lib/matching/recommendation-profile";
import {
  getRecommendedOpportunities,
  recommendationSections,
  type Section,
} from "@/lib/matching/recommendations";
import {
  directoryFromSql,
  directoryOrderSql,
  visibleSql,
} from "@/lib/public/directory-sql";
import {
  getPublicOpportunityPage,
  publicOpportunityPageSize,
} from "@/lib/public/opportunities";
import { requireMatchLab } from "./match-lab";

function reference(file: string, sha: string) {
  const path = resolve(".scale", file);
  assert.equal(
    createHash("sha256").update(readFileSync(path)).digest("hex"),
    sha,
  );
  return path;
}

async function main() {
  const { size, profile } = await requireMatchLab();
  reference(
    "bounded-candidates.ts",
    "580b791032c0a2e6b5b4cdaeff06376492e9525ece09d0888688d0d41f8739b3",
  );
  const path = reference(
    "bounded-prev.ts",
    "0f9cf5f939510b640a79f3e6489aa5407c88d3b3b37e1d53f4b733a1ea7d00e0",
  );
  const baseline = (await import(path)) as {
    getRecommendedOpportunities: typeof getRecommendedOpportunities;
    getProfile: typeof getRecommendationProfile;
  };
  const now = new Date();
  let matches = 0,
    profiles = 0,
    pages = 0,
    counts = 0;
  for (let i = 1; i <= 9; i++) {
    const id = "profile-" + i;
    assert.deepEqual(
      await getRecommendationProfile(id),
      await baseline.getProfile(id),
    );
    profiles++;
    for (const section of Object.keys(recommendationSections) as Section[]) {
      const options = { section, now };
      const actual = await getRecommendedOpportunities(id, options);
      const expected = await baseline.getRecommendedOpportunities(id, options);
      assert.deepEqual(
        actual,
        expected,
        "Ranking, explanations or exclusions changed",
      );
      matches++;
    }
  }
  assert.equal(await getRecommendationProfile("not-in-lab"), null);
  const categories = [
    "STRONG_MATCH",
    "POSSIBLE_MATCH",
    "NOT_ELIGIBLE",
  ] as const;
  for (const student of [
    profile,
    null,
    { ...profile, ageYears: null, gradeYear: null },
    { ...profile, ageYears: 1 },
    {
      ...profile,
      gradeYear: "first year",
      city: null,
      state: null,
      country: null,
    },
    {
      ...profile,
      certifications: ["BLS", "First Aid"],
      country: "United States",
    },
    { ...profile, city: "London", state: null, country: "United Kingdom" },
    { ...profile, gradeYear: "PhD", ageYears: 26 },
    { ...profile, ageYears: 18, gradeYear: "HS_12" },
  ]) {
    const grouped = await visibleEligibilityCounts(student);
    const exact = await prisma.$queryRaw<{ rank: number; n: number }[]>`
      SELECT ${eligibilityRankSql(student)} AS rank, count(*)::int AS n
      ${directoryFromSql} WHERE ${visibleSql(now)} GROUP BY 1`;
    const expected = { STRONG_MATCH: 0, POSSIBLE_MATCH: 0, NOT_ELIGIBLE: 0 };
    for (const { rank, n } of exact) expected[categories[rank]] = n;
    assert.deepEqual(grouped, expected);
    counts += categories.length;
    for (const category of categories) {
      const page = await getPublicOpportunityPage({}, { student, category });
      const rows = await prisma.$queryRaw<{ id: string }[]>`
        SELECT o.id ${directoryFromSql}
        WHERE ${visibleSql(now)} AND ${eligibilitySql(student, category)}
        ORDER BY ${directoryOrderSql("newest")} LIMIT ${publicOpportunityPageSize}`;
      assert.equal(page.totalCount, expected[category]);
      assert.deepEqual(
        page.opportunities.map((item) => item.id),
        rows.map((row) => row.id),
      );
      pages++;
    }
  }
  console.log(JSON.stringify({ size, profiles, matches, counts, pages }));
}
main().finally(() => prisma.$disconnect());
