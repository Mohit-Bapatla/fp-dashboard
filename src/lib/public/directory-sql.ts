import "server-only";
import { programVisibleSince } from "@/lib/opportunities/program-end";

import { Prisma } from "@/generated/prisma/client";
import {
  parseDirectorySearch,
  matchingHostIds,
  searchSql,
} from "./directory-search";
export { directoryRankSql } from "./directory-search";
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

// Match the Discover card when an import contains structured location
// columns but has no freeform location. Empty pieces never add a comma.
export const directoryLocationSql = Prisma.sql`coalesce(
  nullif(btrim(o.location), ''),
  nullif(concat_ws(', ', nullif(btrim(o.city), ''), nullif(btrim(o.state), ''), nullif(btrim(o.country), '')), '')
)`;

export function visibleSql(now: Date) {
  return Prisma.sql`
    o.visibility = 'PUBLIC_DIRECTORY'
    AND o.status = 'PUBLISHED'
    AND o."verificationStatus" = 'VERIFIED'
    AND o."availabilityStatus" IN ('OPEN', 'OPENING_SOON', 'ROLLING')
    AND (o."endsAt" IS NULL OR o."endsAt" >= ${programVisibleSince(now).toISOString()}::timestamp)
    AND (o.deadline IS NULL OR o.deadline >= ${now.toISOString()}::timestamp)
    AND org."verificationStatus" = 'VERIFIED'
    AND NOT org."isSystemPlaceholder"
  `;
}

export function directoryOrderSql(
  sort: PublicOpportunitySort | undefined,
  reverse = false,
) {
  if (reverse) {
    if (sort === "deadline")
      return Prisma.sql`o.deadline DESC NULLS FIRST, o."publishedAt" ASC, o.id DESC`;
    if (sort === "recently-verified")
      return Prisma.sql`o."lastVerifiedAt" ASC NULLS FIRST, o."publishedAt" ASC, o.id DESC`;
    return Prisma.sql`o."publishedAt" ASC, o."createdAt" ASC, o.id DESC`;
  }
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

type DirectoryInput = PublicOpportunityQuery & { exactLocation?: boolean };

export function directoryWhereSql(input: DirectoryInput, now: Date) {
  return whereSql(input, now, searchSql(parseDirectorySearch(input.q ?? "")));
}

export async function preparedDirectoryWhereSql(
  input: DirectoryInput,
  now: Date,
) {
  const plan = parseDirectorySearch(input.q ?? "");
  return whereSql(input, now, searchSql(plan, await matchingHostIds(plan)));
}

function whereSql(input: DirectoryInput, now: Date, search: Prisma.Sql) {
  const clauses = [visibleSql(now)];
  if (
    [input.specialty, input.location, input.paidStatus, input.remoteType].some(
      (value) => value && (value.includes("\0") || value.trim().length > 256),
    )
  )
    return Prisma.sql`FALSE`;
  if (input.q?.trim()) clauses.push(search);
  const { applicationMethod, availabilityStatus, deadline, grade, type } =
    input;
  const specialty = cleanFilter(input.specialty);
  const location = cleanFilter(input.location);
  const paidStatus = cleanFilter(input.paidStatus);
  const remoteType = cleanFilter(input.remoteType);
  if (type) clauses.push(Prisma.sql`o.type = ${type}::"OpportunityType"`);
  if (specialty)
    clauses.push(
      Prisma.sql`left(lower(btrim(o.specialty)), 64) = left(lower(${specialty}), 64) AND btrim(o.specialty) = ${specialty}`,
    );
  if (paidStatus)
    clauses.push(
      Prisma.sql`left(btrim(o."paidStatus"), 64) = left(${paidStatus}, 64) AND btrim(o."paidStatus") = ${paidStatus}`,
    );
  if (remoteType)
    clauses.push(
      Prisma.sql`left(btrim(o."remoteType"), 64) = left(${remoteType}, 64) AND btrim(o."remoteType") = ${remoteType}`,
    );
  if (location) {
    clauses.push(
      input.exactLocation
        ? Prisma.sql`${directoryLocationSql} = ${location}`
        : Prisma.sql`(
            strpos(lower(${directoryLocationSql}), lower(${location})) > 0 OR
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
