import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getModerationChecks } from "@/lib/moderation/moderation-checks";
import { getPagination } from "@/lib/pagination";
import { dashboardSearch, literalContains } from "@/lib/dashboard/search";

type QueueSummary = {
  total: number;
  pending: number;
  flagged: number;
  ids: string[];
  duplicateIds: string[];
};

const unverified = {
  isSystemPlaceholder: false,
  verificationStatus: { not: "VERIFIED" },
} satisfies Prisma.PartnerOrganizationWhereInput;

function listingSummary(page: number, term: string) {
  const { skip, take } = getPagination(page);
  const matches = term
    ? Prisma.sql`(strpos(lower(o.title), lower(${term})) > 0 OR strpos(lower(org.name), lower(${term})) > 0)`
    : Prisma.sql`TRUE`;

  // Keep global status totals and duplicate checks independent of pagination
  // and search. Normalize titles only for hosts represented on this page.
  // As in normalizeModerationToken, U+0130 lowercases to i + a separator and
  // the Kelvin sign lowercases to k. "C" keeps ASCII ranges locale-independent.
  return prisma.$queryRaw<QueueSummary[]>`
    WITH queue AS MATERIALIZED (
      SELECT o.id, o."organizationId", o.title, o."updatedAt",
        o.status = 'PENDING_APPROVAL' AS pending,
        cardinality(o."moderationFlags") > 0 AS flagged,
        ${matches} AS matches
      FROM "Opportunity" o
      JOIN "PartnerOrganization" org ON org.id = o."organizationId"
      WHERE o.visibility = 'PUBLIC_DIRECTORY' AND NOT org."isSystemPlaceholder"
        AND (o.status IN ('PENDING_APPROVAL', 'REJECTED') OR cardinality(o."moderationFlags") > 0)
    ), page AS MATERIALIZED (
      SELECT id, "organizationId", "updatedAt"
      FROM queue WHERE matches ORDER BY "updatedAt" DESC, id
      LIMIT ${take} OFFSET ${skip}
    ), title_groups AS (
      SELECT q.id, count(*) OVER (
        PARTITION BY q."organizationId",
          btrim(regexp_replace(lower(replace(replace(q.title, 'İ', 'i '), 'K', 'k') COLLATE "C"),
            '[^a-z0-9]+', ' ', 'g'))
      ) AS n
      FROM queue q WHERE q."organizationId" IN (SELECT "organizationId" FROM page)
    )
    SELECT count(*) FILTER (WHERE matches)::int AS total,
      count(*) FILTER (WHERE pending)::int AS pending,
      count(*) FILTER (WHERE flagged)::int AS flagged,
      ARRAY(SELECT id FROM page ORDER BY "updatedAt" DESC, id) AS ids,
      ARRAY(SELECT id FROM title_groups WHERE n > 1 AND id IN (SELECT id FROM page)) AS "duplicateIds"
    FROM queue`;
}

// Only called after the administrative route's access check. No queue or
// contact data is cached or shared with public or partner routes.
export async function getModerationPage(
  page: number,
  partnerPage: number,
  query: string,
) {
  const term = dashboardSearch(query);
  const { skip, take } = getPagination(partnerPage);
  const contains = literalContains(term);
  const where: Prisma.PartnerOrganizationWhereInput = term
    ? {
        ...unverified,
        OR: [
          { name: { contains, mode: "insensitive" } },
          { contactEmail: { contains, mode: "insensitive" } },
        ],
      }
    : unverified;

  const [partners, partnerCount, filteredPartnerCount, [summary]] =
    await Promise.all([
      prisma.partnerOrganization.findMany({
        where,
        skip,
        take,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        select: {
          contactEmail: true,
          id: true,
          name: true,
          verificationChecklist: true,
          verificationNotes: true,
          verificationStatus: true,
        },
      }),
      prisma.partnerOrganization.count({ where: unverified }),
      term ? prisma.partnerOrganization.count({ where }) : null,
      listingSummary(page, term),
    ]);

  const rows = summary.ids.length
    ? await prisma.opportunity.findMany({
        where: {
          id: { in: summary.ids },
          visibility: "PUBLIC_DIRECTORY",
          organization: { isSystemPlaceholder: false },
          OR: [
            { status: { in: ["PENDING_APPROVAL", "REJECTED"] } },
            { moderationFlags: { isEmpty: false } },
          ],
        },
        take: getPagination(page).take,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: {
          applicationInstructions: true,
          deadline: true,
          description: true,
          id: true,
          moderationFlags: true,
          moderationNotes: true,
          organization: { select: { name: true, verificationStatus: true } },
          status: true,
          title: true,
        },
      })
    : [];

  const duplicates = new Set(summary.duplicateIds);
  const opportunities = rows.map((opportunity) => {
    const {
      id,
      title,
      moderationFlags,
      moderationNotes,
      organization,
      status,
      deadline,
    } = opportunity;
    return {
      id,
      title,
      moderationFlags,
      moderationNotes,
      organization,
      status,
      deadline,
      checks: getModerationChecks({
        opportunity,
        similarTitleCount: duplicates.has(id) ? 2 : 1,
      }),
    };
  });
  return {
    opportunities,
    partners,
    total: summary.total,
    flaggedCount: summary.flagged,
    pendingCount: summary.pending,
    partnerCount,
    partnerTotal: filteredPartnerCount ?? partnerCount,
  };
}
