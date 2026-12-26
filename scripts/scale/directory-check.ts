import assert from "node:assert/strict";
import { prisma } from "@/lib/db/prisma";
import { fitSql } from "@/lib/matching/fit-sql";
import {
  getOpportunityMatchScore,
  type MatchOpportunity,
  type MatchStudentProfile,
} from "@/lib/matching/match-score";
import { getPublicOpportunityFilterOptions } from "@/lib/public/directory-facets";
import { visibleSql } from "@/lib/public/directory-sql";
import {
  directoryCandidatesSql,
  getStudentDirectoryPage,
} from "@/lib/student/directory-page";
import { getDirectoryFilters } from "@/lib/student/opportunity-filters";
import { getStudentSavedPage, savedWhere } from "@/lib/student/saved-page";
import { requireMatchLab } from "./match-lab";

async function compareFit(base: MatchStudentProfile) {
  const fixtures: Array<MatchOpportunity & { id: string }> = [];
  for (const specialty of [
    null,
    "",
    "Neurology",
    "CARDIOLOGY",
    "Cardiac",
    "Cardiac specialist",
    "Neuro_1",
    "NeuroA1",
    "Lab 20%",
    "Lab 200",
    "Lab \\ panel",
    "Lab  panel",
  ]) {
    for (const location of [null, "TX", "Austin TX USA", "South", "Austin"]) {
      for (const remoteType of [null, "Remote", "Online"]) {
        const i = fixtures.length;
        fixtures.push({
          id: String(i),
          specialty,
          location,
          remoteType,
          title: i % 3 === 0 ? "Summer study" : "Clinic",
          type: i % 4 === 0 ? "RESEARCH" : "EVENT",
          description: i % 5 === 0 ? "Req: Training in CPR" : null,
          eligibilityRequirements: i % 7 === 0 ? "Weekends" : "Nights",
        });
      }
    }
  }
  const profiles: MatchStudentProfile[] = [
    base,
    {
      ...base,
      remotePreference: "remote",
      availability: ["WEEKENDS", "Summer"],
    },
    {
      ...base,
      interestedSpecialties: ["Lab 20%", "Neuro_1", "Lab \\ panel", "Cardiac"],
    },
    {
      ...base,
      interestedSpecialties: [],
      opportunityTypes: [],
      city: null,
      state: null,
      country: null,
    },
  ];
  let tested = 0;
  for (const profile of profiles)
    for (const resume of [
      null,
      { extractedSkills: ["cpr", "20%", "Neuro_1"] },
    ]) {
      const scores = await prisma.$queryRaw<
        Array<{ id: string; score: number }>
      >`
      SELECT o.id,${fitSql(profile, resume)} AS score
      FROM jsonb_populate_recordset(NULL::"Opportunity",${JSON.stringify(fixtures)}::jsonb) o`;
      assert.equal(scores.length, fixtures.length);
      for (const { id, score } of scores) {
        const opportunity = fixtures[Number(id)];
        const expected = getOpportunityMatchScore({
          opportunity,
          profile,
          resume,
        });
        assert.equal(score, expected.score, `Fit at fixture ${id}`);
        tested++;
      }
    }
  return tested;
}

async function main() {
  const { size, profile } = await requireMatchLab();
  const scores = await compareFit(profile);
  const options = await getPublicOpportunityFilterOptions();
  const now = new Date();
  let pages = 0;
  // Compare the short path with the exact SQL order across all categories.
  // These synthetic fixtures have no stored vectors or extracted skills.
  const best = getDirectoryFilters({ sort: "best-fit" }, options, "student");
  for (const learner of [
    profile,
    { ...profile, ageYears: null, gradeYear: null },
    { ...profile, ageYears: 1 },
    {
      ...profile,
      interestedSpecialties: [
        "Cardio",
        "Research",
        "Ophthal",
        "Neuro",
        "%",
        "_",
      ],
    },
    {
      ...profile,
      interestedSpecialties: [],
      opportunityTypes: [],
      city: null,
      country: null,
      state: null,
      locationPreference: null,
    },
  ]) {
    const unpartitioned = await prisma.$queryRaw<{ id: string }[]>(
      directoryCandidatesSql({
        where: visibleSql(now),
        filters: best,
        profile: learner,
        resume: null,
        offset: 0,
      }),
    );
    const pages: string[] = [];
    for (let requestedPage = 1; requestedPage <= 4; requestedPage++) {
      const part = await getStudentDirectoryPage({
        filters: best,
        profile: learner,
        requestedPage,
        now,
      });
      pages.push(...part.listings.map(({ opportunity }) => opportunity.id));
    }
    assert.deepEqual(
      pages,
      unpartitioned.map((row) => row.id),
    );
  }
  for (const params of [
    { sort: "best-fit" },
    { q: "research" },
    { sort: "deadline", eligibility: "POSSIBLE_MATCH" },
    { eligibility: "STRONG_MATCH" },
    { eligibility: "NOT_ELIGIBLE" },
  ]) {
    const filters = getDirectoryFilters(params, options, "student");
    const seen = new Set<string>();
    for (let requestedPage = 1; requestedPage <= 5; requestedPage++) {
      const current = await getStudentDirectoryPage({
        filters,
        requestedPage,
        profile,
        now,
      });
      assert.equal(current.page, requestedPage);
      assert.equal(
        current.listings.length,
        Math.min(12, current.totalCount - seen.size),
      );
      for (const row of current.listings) {
        const id = row.opportunity.id;
        assert(!seen.has(id), "Duplicate across pages");
        seen.add(id);
        if (params.eligibility)
          assert.equal(row.eligibility.category, params.eligibility);
        if (row.saved) {
          const key = { ...savedWhere(profile.id), opportunityId: id };
          assert.equal(await prisma.savedOpportunity.count({ where: key }), 1);
        }
      }
      pages++;
      if (current.totalPages === requestedPage) break;
    }
  }
  const saved = new Set<string>();
  let alerts = 0;
  for (let page = 1; ; page++) {
    const result = await getStudentSavedPage(profile.id, page);
    assert.equal(result.page, page);
    assert(result.items.length <= 20);
    for (const item of result.items) {
      const id = item.opportunity.id;
      assert(!saved.has(id));
      saved.add(id);
      if (item.followReopening) alerts++;
    }
    if (page === result.totalPages) {
      assert.equal(alerts, result.alerts);
      assert.equal(saved.size, result.totalCount);
      break;
    }
  }
  assert.equal(
    await prisma.savedOpportunity.count({ where: savedWhere(profile.id) }),
    saved.size,
  );
  const owned = await prisma.savedOpportunity.count({
    where: { ...savedWhere(profile.id), opportunityId: { in: [...saved] } },
  });
  assert.equal(owned, saved.size);
  const empty = await getStudentSavedPage(null, 1);
  assert.equal(empty.items.length, 0);
  console.log(
    JSON.stringify({ size, scores, pages, saved: saved.size, alerts }),
  );
}
main().finally(() => prisma.$disconnect());
