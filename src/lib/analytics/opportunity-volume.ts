import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { OpportunityStatus } from "@/generated/prisma/enums";
import { submittedStatuses } from "@/lib/applications/submission";
import { prisma } from "@/lib/db/prisma";
import { getPagination } from "@/lib/pagination";

// Reporting includes unpublished public listings. Private student workspaces,
// placeholder hosts and drafts are excluded before counting or sorting.
export const publicListingSql = Prisma.sql`
  o.visibility = 'PUBLIC_DIRECTORY' AND NOT org."isSystemPlaceholder"
`;

export function submittedSql(cutoff: Date | null = null) {
  return Prisma.sql`
    a."submittedAt" IS NOT NULL
    AND a.status IN (${Prisma.join(submittedStatuses.map((value) => Prisma.sql`${value}::"ApplicationStatus"`))})
    ${cutoff ? Prisma.sql`AND a."submittedAt" >= ${cutoff.toISOString()}::timestamp` : Prisma.empty}
  `;
}

type OpportunityVolume = {
  id: string;
  title: string;
  status: OpportunityStatus;
  organizationName: string;
  applications: number;
};

// A filtered Prisma _count does not restrict the orderBy relation count.
// Aggregate genuine submissions first, then rank. The overview includes zeroes
// if fewer than ten listings have applicants. The period chart does not.
export async function getAdminOpportunityVolume(
  report: { kind: "overview" } | { kind: "period"; cutoff: Date | null },
) {
  const condition = submittedSql(
    report.kind === "period" ? report.cutoff : null,
  );
  const fill =
    report.kind === "overview"
      ? Prisma.sql`
    UNION ALL (
      SELECT o.id, o.title, o.status, org.name, 0
      FROM "Opportunity" o
      JOIN "PartnerOrganization" org ON org.id = o."organizationId"
      WHERE ${publicListingSql}
        AND NOT EXISTS (SELECT FROM "Application" a WHERE a."opportunityId" = o.id AND ${condition})
      ORDER BY left(o.title,96), o.title, o.id
      LIMIT (10 - (SELECT count(*) FROM ranked))
    )`
      : Prisma.empty;
  return prisma.$queryRaw<OpportunityVolume[]>`
    WITH ranked AS MATERIALIZED (
      SELECT o.id, o.title, o.status, org.name AS "organizationName", totals.applications
      FROM (
        SELECT a."opportunityId", count(*)::int AS applications
        FROM "Application" a WHERE ${condition}
        GROUP BY a."opportunityId"
      ) totals
      JOIN "Opportunity" o ON o.id = totals."opportunityId"
      JOIN "PartnerOrganization" org ON org.id = o."organizationId"
      WHERE ${publicListingSql}
      ORDER BY totals.applications DESC, o.title, o.id
      LIMIT 10
    )
    SELECT * FROM ranked ${fill}
    ORDER BY applications DESC, title, id`;
}

// The caller obtains these IDs from getCurrentPartnerContext, never the URL.
function partnerListingSql(organizationIds: string[]) {
  return Prisma.sql`${publicListingSql} AND o."organizationId" = ANY(${organizationIds}::text[])`;
}

export async function getPartnerOpportunityVolume(
  organizationIds: string[],
  page: number | "top",
) {
  if (!organizationIds.length) return [];
  const { skip, take } =
    page === "top" ? { skip: 0, take: 10 } : getPagination(page);
  return prisma.$queryRaw<OpportunityVolume[]>`
    SELECT o.id, o.title, o.status, org.name AS "organizationName", count(a.id)::int AS applications
    FROM "Opportunity" o
    JOIN "PartnerOrganization" org ON org.id = o."organizationId"
    LEFT JOIN "Application" a ON a."opportunityId" = o.id AND ${submittedSql()}
    WHERE ${partnerListingSql(organizationIds)}
    GROUP BY o.id, org.id
    ORDER BY applications DESC, o.title, o.id
    LIMIT ${take} OFFSET ${skip}`;
}

export async function getPartnerAverageReviewDays(organizationIds: string[]) {
  if (!organizationIds.length) return null;
  const [row] = await prisma.$queryRaw<{ days: number | null }[]>`
    SELECT (avg(extract(epoch from (a."reviewedAt" - a."submittedAt"))) / 86400)::float8 AS days
    FROM "Application" a
    JOIN "Opportunity" o ON o.id = a."opportunityId"
    JOIN "PartnerOrganization" org ON org.id = o."organizationId"
    WHERE ${partnerListingSql(organizationIds)} AND ${submittedSql()}
      AND a.status IN ('INTERVIEW', 'ACCEPTED') AND a."reviewedAt" >= a."submittedAt"`;
  return row.days === null ? null : Math.round(row.days);
}
