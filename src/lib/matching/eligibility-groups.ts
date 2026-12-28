import "server-only";
import { programVisibleSince } from "@/lib/opportunities/program-end";
import { prisma } from "@/lib/db/prisma";
import { publicCatalogCache } from "@/lib/public/catalog-cache";
import {
  directoryFromSql,
  directoryOrderSql,
  visibleSql,
} from "@/lib/public/directory-sql";
import { noUnresolvedRequirementsSql } from "./eligibility-sql";
import { parseGradeLevelCode } from "./grade-levels";
import {
  evaluateOpportunityEligibility,
  type EligibilityCategory,
  type EligibilityStudent,
  type EligibilityOpportunity,
} from "./opportunity-eligibility";

const groupLimit = 2048;
type Group = EligibilityOpportunity & {
  n: number;
  nextDeadline: Date | null;
  oversized: boolean;
  review: boolean;
};

// Share only a histogram of requirements from the currently public catalog.
// No student, activity, location preference, match, listing ID or search term
// is part of the key or the snapshot. All output categories stay per request.
const publicRequirementGroups = publicCatalogCache(async (now: Date) => {
  const groups = await prisma.$queryRaw<Group[]>`
   WITH groups AS (
     SELECT o."minimumAge", o."maximumAge", o."acceptedGradeLevels",
       o."requiredCertifications", nullif(o."geographicScope",'') AS scope,
       CASE WHEN nullif(o."geographicScope",'') IS NOT NULL
         THEN concat_ws(', ',nullif(o.city,''),nullif(o.state,''),nullif(o.country,'')) END AS place,
       NOT ${noUnresolvedRequirementsSql} AS review,
       count(*)::int AS n, min(o.deadline) AS "nextDeadline"
     ${directoryFromSql} WHERE ${visibleSql(now)}
     GROUP BY 1,2,3,4,5,6,7 LIMIT ${groupLimit + 1}
   ), bounded AS (
     SELECT groups.*,
       coalesce(cardinality("acceptedGradeLevels"),0)>64 OR
       coalesce(cardinality("requiredCertifications"),0)>32 OR
       octet_length(concat(scope,place,array_to_string("requiredCertifications",'')))>1024 AS oversized
     FROM groups
   )
   SELECT n,review,oversized,"minimumAge","maximumAge","nextDeadline",
     CASE WHEN NOT oversized THEN scope END AS "geographicScope",
     CASE WHEN NOT oversized THEN place END AS city,
     CASE WHEN NOT oversized THEN "acceptedGradeLevels"::text[] END AS "acceptedGradeLevels",
     CASE WHEN NOT oversized THEN "requiredCertifications" END AS "requiredCertifications"
   FROM bounded`;
  // An incomplete snapshot must never be used as an estimate. Returning null
  // routes callers to the original exact SQL count on high-cardinality data.
  if (groups.length > groupLimit || groups.some((group) => group.oversized)) {
    return { value: null, nextDeadline: null };
  }
  let nextDeadline: Date | null = null;
  for (const group of groups) {
    if (
      group.nextDeadline &&
      (!nextDeadline || group.nextDeadline < nextDeadline)
    )
      nextDeadline = group.nextDeadline;
  }
  return { value: groups, nextDeadline };
});

export async function visibleEligibilityCounts(
  student: EligibilityStudent,
): Promise<Record<EligibilityCategory, number> | null> {
  const requestedDay = programVisibleSince(new Date());
  const groups = await publicRequirementGroups();
  if (groups === null) return null;
  const counts = { STRONG_MATCH: 0, POSSIBLE_MATCH: 0, NOT_ELIGIBLE: 0 };
  const now = new Date();
  // A load spanning UTC midnight may still reflect yesterday's program end dates.
  if (+requestedDay !== +programVisibleSince(now)) return null;
  for (const group of groups) {
    if (group.nextDeadline && group.nextDeadline < now) return null;
    // All fields collapsed into review have the same effect on category.
    // Card-level reasons are always evaluated on the full selected listing.
    const opportunity = group.review
      ? { ...group, eligibilityUnknowns: ["review"] }
      : group;
    const { category } = evaluateOpportunityEligibility({
      opportunity,
      student,
      now,
    });
    counts[category] += group.n;
  }
  return counts;
}

export async function countVisibleEligibility(
  student: EligibilityStudent,
  category: EligibilityCategory,
): Promise<number | null> {
  if (
    category === "STRONG_MATCH" &&
    (student?.ageYears == null || !parseGradeLevelCode(student.gradeYear))
  )
    return 0;
  return (await visibleEligibilityCounts(student))?.[category] ?? null;
}

// A prefix can prove the first page only in the same newest-first order.
// Callers recheck visibility and eligibility in SQL. If too few IDs survive,
// they retry without this bound, so rare cohorts remain discoverable.
export const latestPublicIds = publicCatalogCache(async (now: Date) => {
  const rows = await prisma.$queryRaw<
    Array<{ id: string; deadline: Date | null }>
  >`
   SELECT o.id, o.deadline ${directoryFromSql} WHERE ${visibleSql(now)}
   ORDER BY ${directoryOrderSql("newest")} LIMIT 512`;
  let nextDeadline: Date | null = null;
  for (const { deadline } of rows)
    if (deadline && (!nextDeadline || deadline < nextDeadline))
      nextDeadline = deadline;
  return { value: rows.map((row) => row.id), nextDeadline };
});
