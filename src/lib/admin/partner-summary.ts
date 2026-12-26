import "server-only";
import { programVisibleSince } from "@/lib/opportunities/program-end";

import { Prisma } from "@/generated/prisma/client";
import { submittedSql } from "@/lib/analytics/opportunity-volume";
import { getOrganizationChoices } from "@/lib/dashboard/catalog-choices";
import { prisma } from "@/lib/db/prisma";
import { preparableAvailabilityStatuses } from "@/lib/opportunities/student-visibility";
import {
  defaultPageSize,
  getPagination,
  getTotalPages,
} from "@/lib/pagination";

type PartnerSummary = {
  id: string;
  listings: { id: string; title: string }[];
  livePartnerOffer: boolean;
  opportunityCount: number;
  applicationCount: number;
};

// Only the six preview links for each visible partner leave PostgreSQL.
// Counts, submitted applications and provider status cover every listing
// belonging to those hosts, including records outside the preview.
export async function getAdminPartnerSummaries(
  ids: string[],
  now = new Date(),
) {
  if (ids.length > defaultPageSize)
    throw new Error("Expected one organization page");
  if (!ids.length) return new Map<string, PartnerSummary>();
  const statuses = Prisma.join(
    preparableAvailabilityStatuses.map(
      (status) => Prisma.sql`${status}::"OpportunityAvailabilityStatus"`,
    ),
  );
  const rows = await prisma.$queryRaw<PartnerSummary[]>`
    WITH hosts AS MATERIALIZED (
      SELECT id FROM "PartnerOrganization"
      WHERE id = ANY(${ids}::text[]) AND NOT "isSystemPlaceholder"
    ), totals AS (
      SELECT o."organizationId" AS id, count(*)::int AS n,
        bool_or(o."relationshipType" = 'FP_PARTNER' AND o.status = 'PUBLISHED'
          AND o."verificationStatus" = 'VERIFIED'
          AND o."availabilityStatus" IN (${statuses})
          AND (o."endsAt" IS NULL OR o."endsAt" >= ${programVisibleSince(now).toISOString()}::timestamp)
          AND (o.deadline IS NULL OR o.deadline >= ${now.toISOString()}::timestamp)) AS live
      FROM hosts h JOIN "Opportunity" o ON o."organizationId"=h.id
      WHERE o.visibility = 'PUBLIC_DIRECTORY'
      GROUP BY o."organizationId"
    ), submissions AS (
      SELECT o."organizationId" AS id, count(*)::int AS n
      FROM hosts h JOIN "Opportunity" o ON o."organizationId"=h.id
      JOIN "Application" a ON a."opportunityId"=o.id
      WHERE o.visibility = 'PUBLIC_DIRECTORY' AND ${submittedSql()}
      GROUP BY o."organizationId"
    )
    SELECT h.id, coalesce(t.n,0) AS "opportunityCount",
      coalesce(t.live,false) AS "livePartnerOffer",
      coalesce(s.n,0) AS "applicationCount",
      coalesce((
        SELECT json_agg(preview) FROM (
          SELECT o.id, o.title FROM "Opportunity" o
          WHERE o."organizationId"=h.id AND o.visibility='PUBLIC_DIRECTORY'
          ORDER BY o."updatedAt" DESC, o.id LIMIT 6
        ) preview
      ),'[]'::json) AS listings
    FROM hosts h LEFT JOIN totals t ON t.id=h.id LEFT JOIN submissions s ON s.id=h.id`;
  return new Map(rows.map((row) => [row.id, row]));
}

export async function getPendingPartnerLinks(requestedPage: number) {
  const where = { role: "PARTNER" as const, partnerMemberships: { none: {} } };
  const count = await prisma.user.count({ where });
  const pageSize = 8;
  const totalPages = getTotalPages(count, pageSize);
  const { page, skip, take } = getPagination(
    Math.min(requestedPage, totalPages),
    pageSize,
  );
  const [users, organizations] = count
    ? await Promise.all([
        prisma.user.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "asc" }],
          skip,
          take,
          select: { id: true, email: true, firstName: true, lastName: true },
        }),
        getOrganizationChoices(true),
      ])
    : [[], null];
  return { count, page, totalPages, users, organizations };
}
