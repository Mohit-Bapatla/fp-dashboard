import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type {
  PublicOpportunityQuery,
  PublicOpportunitySort,
} from "@/lib/public/opportunities";

// Keep the static statuses literal. PostgreSQL can then use partial indexes
// even if a pooler reuses a generic query plan. Compare the full predicate
// with studentDirectoryOpportunityWhere in the disposable database tests.
export const directoryFromSql = Prisma.sql`
  FROM "Opportunity" o
  JOIN "PartnerOrganization" org ON org.id = o."organizationId"
`;

export function visibleSql(now: Date) {
  return Prisma.sql`
    o.visibility = 'PUBLIC_DIRECTORY'
    AND o.status = 'PUBLISHED'
    AND o."verificationStatus" = 'VERIFIED'
    AND o."availabilityStatus" IN ('OPEN', 'OPENING_SOON', 'ROLLING')
    AND (o.deadline IS NULL OR o.deadline >= ${now.toISOString()}::timestamp)
    AND org."verificationStatus" = 'VERIFIED'
    AND NOT org."isSystemPlaceholder"
  `;
}

export function directoryOrderSql(sort: PublicOpportunitySort | undefined) {
  if (sort === "deadline") {
    return Prisma.sql`o.deadline ASC NULLS LAST, o."publishedAt" DESC, o.id ASC`;
  }
  if (sort === "recently-verified") {
    return Prisma.sql`o."lastVerifiedAt" DESC NULLS LAST, o."publishedAt" DESC, o.id ASC`;
  }
  return Prisma.sql`o."publishedAt" DESC, o."createdAt" DESC, o.id ASC`;
}

function cleanFilter(value?: string) {
  return value?.trim().slice(0, 256);
}

export function directoryWhereSql(
  input: PublicOpportunityQuery & { exactLocation?: boolean },
  now: Date,
) {
  const clauses = [visibleSql(now)];
  const { applicationMethod, availabilityStatus, deadline, grade, type } =
    input;
  const specialty = cleanFilter(input.specialty);
  const location = cleanFilter(input.location);
  const paidStatus = cleanFilter(input.paidStatus);
  const remoteType = cleanFilter(input.remoteType);
  if (type) clauses.push(Prisma.sql`o.type = ${type}::"OpportunityType"`);
  if (specialty) clauses.push(Prisma.sql`o.specialty = ${specialty}`);
  if (paidStatus) clauses.push(Prisma.sql`o."paidStatus" = ${paidStatus}`);
  if (remoteType) clauses.push(Prisma.sql`o."remoteType" = ${remoteType}`);
  if (location) {
    clauses.push(
      input.exactLocation
        ? Prisma.sql`o.location = ${location}`
        : Prisma.sql`(
            strpos(lower(o.location), lower(${location})) > 0 OR
            strpos(lower(o.city), lower(${location})) > 0 OR
            strpos(lower(o.state), lower(${location})) > 0 OR
            strpos(lower(o.country), lower(${location})) > 0
          )`,
    );
  }
  if (grade) {
    clauses.push(
      Prisma.sql`o."acceptedGradeLevels" @> ARRAY[${grade}::"GradeLevelCode"]`,
    );
  }
  if (availabilityStatus) {
    clauses.push(
      Prisma.sql`o."availabilityStatus" = ${availabilityStatus}::"OpportunityAvailabilityStatus"`,
    );
  }

  if (deadline === "rolling") {
    clauses.push(
      Prisma.sql`(o."isRolling" OR o."availabilityStatus" = 'ROLLING')`,
    );
  } else if (deadline) {
    const days = deadline === "30-days" ? 30 : deadline === "60-days" ? 60 : 90;
    const through = new Date(now);
    through.setUTCDate(through.getUTCDate() + days);
    // The visibility check already enforces the inclusive lower bound.
    clauses.push(Prisma.sql`o.deadline <= ${through.toISOString()}::timestamp`);
  }
  if (applicationMethod === "EXTERNAL_PORTAL") {
    clauses.push(
      Prisma.sql`(o."relationshipType" = 'EXTERNAL_PUBLIC' OR o."applicationMethod" = 'EXTERNAL_PORTAL')`,
    );
  } else if (applicationMethod) {
    clauses.push(
      Prisma.sql`o."relationshipType" <> 'EXTERNAL_PUBLIC'
        AND o."applicationMethod" = ${applicationMethod}::"ApplicationMethod"`,
    );
  }
  return Prisma.join(clauses, " AND ");
}
