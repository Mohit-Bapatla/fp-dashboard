import assert from "node:assert/strict";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  eligibilitySql,
  eligibilityRankSql,
} from "@/lib/matching/eligibility-sql";
import { gradeLevelCodes } from "@/lib/matching/grade-levels";
import {
  evaluateOpportunityEligibility,
  type EligibilityOpportunity,
  type EligibilityStudent,
} from "@/lib/matching/opportunity-eligibility";
import { requireMatchLab } from "./match-lab";

// Generate deterministic interactions among the structured requirements using
// the real enum and array types. No fixture writes or network services.
const profiles: EligibilityStudent[] = [
  null,
  {},
  { ageYears: 17 },
  { gradeYear: "11th" },
  {
    gradeYear: "constructor",
    ageYears: 18,
    certifications: ["CPR"],
    city: "   ",
  },
  { gradeYear: "unreported", country: "UK", ageYears: 17 },
  {
    gradeYear: "high school freshman",
    country: "United States",
    state: "TX",
    city: "Austin",
    ageYears: 14,
    certifications: ["BLS", "CPR"],
  },
  {
    gradeYear: "Grade 12",
    country: "U.S.A.",
    state: "TX",
    city: "Austin",
    ageYears: 18,
  },
  {
    gradeYear: "college senior",
    country: "Canada",
    state: "QC",
    city: "Montréal",
    ageYears: 21,
    certifications: ["CPR / AED"],
  },
  {
    gradeYear: "gap year",
    country: "India",
    ageYears: 23,
    certifications: ["BLS"],
  },
  {
    gradeYear: "medical student",
    ageYears: 27,
    city: "İstanbul",
    country: "Turkey",
  },
  {
    gradeYear: "HS_12",
    ageYears: 16,
    country: "日本",
    city: "東京",
    certifications: [""],
  },
  ...gradeLevelCodes.map((gradeYear) => ({
    gradeYear,
    ageYears: 19,
    city: "Austin",
    state: "TX",
    country: "USA",
    certifications: ["CPR"],
  })),
];

const base: EligibilityOpportunity = {
  minimumAge: 14,
  maximumAge: 28,
  acceptedGradeLevels: [...gradeLevelCodes],
  specialty: "Cardiology",
  type: "RESEARCH",
};
const cases: EligibilityOpportunity[] = [
  {},
  base,
  { ...base, minimumAge: 18, maximumAge: 18 },
  ...[
    "residencyRequirement",
    "citizenshipRequirement",
    "requiredExperience",
    "scheduleRequirements",
  ].map((key) => ({ ...base, [key]: "Check" })),
  ...["workAuthorizationRequired", "parentPermissionRequired"].map((key) => ({
    ...base,
    [key]: true,
  })),
  { ...base, eligibilityUnknowns: ["age"] },
  { ...base, minimumGpa: 0 },
  ...[
    "Local",
    "National",
    "United States nationwide",
    "\tUSA\u00a0",
    "",
    "USA-specific",
    "Texas",
  ].flatMap((geographicScope) => [
    { ...base, geographicScope },
    { ...base, geographicScope, city: "Austin", state: "TX", country: "USA" },
    { ...base, geographicScope, state: "TX" },
    { ...base, geographicScope, city: "Montréal", country: "Canada" },
    { ...base, geographicScope, city: "İstanbul" },
    { ...base, geographicScope, country: "日本" },
  ]),
  ...[
    ["CPR"],
    ["CPR", "BLS"],
    ["CPR / AED"],
    [""],
    ["B.L.S."],
    ["C'pr"],
    ["Not CPR"],
    [],
  ].map((requiredCertifications) => ({ ...base, requiredCertifications })),
];
let value = 3127;
function pick<T>(array: T[]) {
  value = (value * 48271) % 2147483647;
  return array[value % array.length];
}
for (let i = 0; i < 2000; i++) {
  cases.push({
    ...pick(cases.slice(0, 59)),
    minimumAge: pick([14, 16, 18, 21, null]),
    maximumAge: pick([16, 19, 23, null, null]),
    acceptedGradeLevels: pick([
      [],
      ["HS_9", "HS_10"],
      ["HS_11", "HS_12"],
      [pick([...gradeLevelCodes])],
      [...gradeLevelCodes],
    ]),
    requiredCertifications: pick([[], [], ["CPR"], ["CPR", "BLS"], ["BLS"]]),
    eligibilityUnknowns: pick([[], [], [], ["field"]]),
    scheduleRequirements: pick([null, null, "evening"]),
  });
}

async function main() {
  await requireMatchLab();
  const input = JSON.stringify(
    cases.map((item, i) => ({ id: String(i), ...item })),
  );
  const counts = [0, 0, 0];
  for (const student of profiles) {
    const rows = await prisma.$queryRaw<
      Array<{
        id: string;
        rank: number;
        strong: boolean;
        possible: boolean;
        blocked: boolean;
      }>
    >(Prisma.sql`
      SELECT o.id, ${eligibilityRankSql(student)} AS rank,
        ${eligibilitySql(student, "STRONG_MATCH")} AS strong,
        ${eligibilitySql(student, "POSSIBLE_MATCH")} AS possible,
        ${eligibilitySql(student, "NOT_ELIGIBLE")} AS blocked
      FROM jsonb_populate_recordset(NULL::"Opportunity",${input}::jsonb) o`);
    assert.equal(rows.length, cases.length);
    for (const row of rows) {
      const opportunity = cases[Number(row.id)];
      const category = evaluateOpportunityEligibility({
        student,
        opportunity,
      }).category;
      const expected = [
        "STRONG_MATCH",
        "POSSIBLE_MATCH",
        "NOT_ELIGIBLE",
      ].indexOf(category);
      counts[expected]++;
      assert.deepEqual(
        [row.rank, row.strong, row.possible, row.blocked],
        [expected, expected === 0, expected === 1, expected === 2],
        JSON.stringify({ student, opportunity, category, row }),
      );
    }
  }
  console.log(
    JSON.stringify({
      profiles: profiles.length,
      cases: cases.length,
      comparisons: profiles.length * cases.length,
      counts,
    }),
  );
}
main().finally(() => prisma.$disconnect());
