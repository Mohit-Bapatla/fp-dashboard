import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { OpportunityType } from "@/generated/prisma/enums";
import {
  allRequirementsKnownSql,
  noEligibilityConflictSql,
} from "@/lib/matching/eligibility-sql";
import type { EligibilityStudent } from "@/lib/matching/opportunity-eligibility";
import type { Section } from "@/lib/matching/recommendations";
import {
  directoryFromSql,
  directoryOrderSql,
  visibleSql,
} from "@/lib/public/directory-sql";

export const paidLabels = ["paid", "stipend", "stipend available", "salaried"];
export const remoteLabels = ["remote", "virtual", "online"];
export const localLabels = [
  "in person",
  "in-person",
  "hybrid",
  "onsite",
  "on-site",
];
export const simple = (value?: string | null) =>
  value?.trim().toLowerCase() ?? "";
export const day = 86_400_000;

type Signal = {
  opportunity: { type: OpportunityType; specialty: string | null };
};
type CandidateProfile = NonNullable<EligibilityStudent> & {
  paidOnlyPreference: boolean | null;
  feePreference: string | null;
  remotePreference: string | null;
  maximumTravelMiles: number | null;
  savedOpportunities: Array<Signal & { dismissedAt: Date | null }>;
  opportunityTypes: OpportunityType[];
  interestedSpecialties: string[];
};
const recent = 64;
const focused = 64;
const ending = 32;
export const recommendationCandidateLimit = recent + focused + ending;

const cost = Prisma.sql`lower(btrim(coalesce(o."paidStatus",'')))`;
const remote = Prisma.sql`lower(btrim(o."remoteType")) IN (${Prisma.join(remoteLabels)})`;
const local = Prisma.sql`lower(btrim(o."remoteType")) IN (${Prisma.join(localLabels)})`;
const paid = Prisma.sql`${cost} IN (${Prisma.join(paidLabels)})`;
const free = Prisma.sql`${cost} = 'free'`;
const specialties = (values: string[]) =>
  Prisma.sql`(o.specialty IS NOT NULL AND left(lower(btrim(o.specialty)),64) = ANY(${values.map((v) => [...v].slice(0, 64).join(""))}::text[]) AND lower(btrim(o.specialty)) = ANY(${values}::text[]))`;
const categories = (types: OpportunityType[]) =>
  Prisma.sql`o.type = ANY(${types}::"OpportunityType"[])`;
export const explicitlyRemote = (preference: string | null) =>
  ["remote only", "remote-only"].includes(simple(preference));

// This score only guides the narrow type/specialty walk. The final rank
// retains the full text, history, skills and stored-vector signals in TS.
function focusedOrderSql(profile: CandidateProfile, now: Date) {
  const near = Prisma.sql`(${local} AND lower(btrim(o.state))=${simple(profile.state)})`;
  return Prisma.sql`(
    CASE WHEN ${allRequirementsKnownSql(profile)} THEN 15 ELSE 0 END
    + CASE WHEN ${Boolean(simple(profile.state))} AND ${near} THEN 12 ELSE 0 END
    + CASE WHEN ${Boolean(simple(profile.remotePreference))} AND
      lower(btrim(o."remoteType"))=${simple(profile.remotePreference)} THEN 15 ELSE 0 END
    + CASE WHEN ${paid} OR ${free} THEN 5 ELSE 0 END
    + CASE WHEN o.deadline <= ${new Date(+now + 14 * day).toISOString()}::timestamp THEN 3 ELSE 0 END
    + CASE WHEN o."lastVerifiedAt" >= ${new Date(+now - 30 * day).toISOString()}::timestamp THEN 3 ELSE 0 END
  ) DESC, ${directoryOrderSql("deadline")}`;
}

/**
 * Three small, deterministic index walks avoid loading the catalog or an
 * unbounded list of prior actions. Apply student constraints BEFORE each
 * limit. Soft preferences guide the focused walk and final scoring.
 */
export function recommendationCandidateSql({
  profile,
  studentProfileId,
  section,
  now,
  since,
}: {
  profile: CandidateProfile;
  studentProfileId: string | null;
  section: Section;
  now: Date;
  since?: Date;
}) {
  const clauses = [visibleSql(now), noEligibilityConflictSql(profile)];
  if (studentProfileId) {
    // Build the account exclusion set inside PostgreSQL once per lane.
    // Both keys are required in the schema. Explicit null guards also keep
    // NOT IN safe if a future migration changes either relation.
    clauses.push(Prisma.sql`o.id NOT IN (
        SELECT a."opportunityId" FROM "Application" a
        WHERE a."studentProfileId"=${studentProfileId} AND a."opportunityId" IS NOT NULL
        UNION ALL
        SELECT s."opportunityId" FROM "SavedOpportunity" s
        WHERE s."studentProfileId"=${studentProfileId} AND s."opportunityId" IS NOT NULL
      )`);
  }
  if (!studentProfileId && profile.opportunityTypes.length)
    clauses.push(categories(profile.opportunityTypes));
  if (
    (profile.paidOnlyPreference || section === "paid") &&
    (profile.feePreference === "FREE_ONLY" || section === "free")
  )
    return null;
  if (profile.paidOnlyPreference || section === "paid") clauses.push(paid);
  if (profile.feePreference === "FREE_ONLY" || section === "free")
    clauses.push(free);
  if (profile.feePreference === "AVOID_FEES")
    clauses.push(Prisma.sql`${cost} !~ '^(fee|paid by student|tuition)'`);
  if (section === "remote" || explicitlyRemote(profile.remotePreference))
    clauses.push(remote);
  if (section === "near") {
    if (!simple(profile.state)) return null;
    clauses.push(
      local,
      Prisma.sql`lower(btrim(o.state))=${simple(profile.state)}`,
    );
  }
  if (section === "saved") {
    const saved = profile.savedOpportunities.filter(
      (item) => !item.dismissedAt,
    );
    if (!saved.length) return null;
    const types = [...new Set(saved.map((item) => item.opportunity.type))];
    const subjects = [
      ...new Set(
        saved.map((item) => simple(item.opportunity.specialty)).filter(Boolean),
      ),
    ];
    clauses.push(
      Prisma.sql`(${categories(types)} OR ${specialties(subjects)})`,
    );
  }
  if (section === "new") {
    clauses.push(
      Prisma.sql`o."publishedAt" BETWEEN ${(since ?? new Date(+now - 7 * day)).toISOString()}::timestamp AND ${now.toISOString()}::timestamp`,
    );
  }
  if (section === "closing")
    clauses.push(
      Prisma.sql`o.deadline >= ${now.toISOString()}::timestamp AND o.deadline <= ${new Date(+now + 14 * day).toISOString()}::timestamp`,
    );
  if (section === "opening")
    clauses.push(Prisma.sql`o."availabilityStatus"='OPENING_SOON' AND
      (o."opensAt" IS NULL OR o."opensAt" > ${now.toISOString()}::timestamp)`);

  const where = Prisma.join(clauses, " AND ");
  const candidateWindow = (
    condition: Prisma.Sql,
    order: Prisma.Sql,
    limit: number,
  ) => Prisma.sql`(
    SELECT o.id ${directoryFromSql}
    WHERE ${where} AND ${condition}
    ORDER BY ${order}
    LIMIT ${limit}
  )`;
  const windows = [
    candidateWindow(Prisma.sql`TRUE`, directoryOrderSql("newest"), recent),
    candidateWindow(
      Prisma.sql`o.deadline >= ${now.toISOString()}::timestamp`,
      directoryOrderSql("deadline"),
      ending,
    ),
  ];
  const interests = profile.interestedSpecialties.map(simple).filter(Boolean);
  const preferences = [];
  if (profile.opportunityTypes.length)
    preferences.push(categories(profile.opportunityTypes));
  if (interests.length) preferences.push(specialties(interests));
  if (profile.maximumTravelMiles && simple(profile.city)) {
    // City and remote are hints only. State or city is not a distance proof.
    preferences.push(
      Prisma.sql`(${remote} OR lower(btrim(o.city))=${simple(profile.city)})`,
    );
  } else if (simple(profile.remotePreference) === "remote")
    preferences.push(remote);
  if (preferences.length)
    windows.push(
      candidateWindow(
        Prisma.join(preferences, " AND "),
        interests.length && profile.opportunityTypes.length
          ? focusedOrderSql(profile, now)
          : directoryOrderSql("newest"),
        focused,
      ),
    );
  return Prisma.join(windows, " UNION ");
}
