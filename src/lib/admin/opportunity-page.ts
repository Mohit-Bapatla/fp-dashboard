import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type {
  OpportunityStatus,
  OpportunityType,
} from "@/generated/prisma/enums";
import { publicListingSql } from "@/lib/analytics/opportunity-volume";
import { dashboardSearch } from "@/lib/dashboard/search";
import { prisma } from "@/lib/db/prisma";
import { getPagination } from "@/lib/pagination";

type ListingQuery = {
  page: number;
  query?: string;
  status?: OpportunityStatus | "";
  type?: OpportunityType | "";
};
type Summary = {
  totalCount: number;
  draftCount: number;
  publishedCount: number;
  partnerCount: number;
  filteredCount: number;
  ids: string[];
};

const catalog = Prisma.sql`
  FROM "Opportunity" o
  JOIN "PartnerOrganization" org ON org.id = o."organizationId"
  WHERE ${publicListingSql}
`;

// Return only the requested page and exact totals. Scope both stages so
// a visibility change between the reads can never expose a private record.
export async function getAdminOpportunityPage({
  page,
  query,
  status,
  type,
}: ListingQuery) {
  const term = dashboardSearch(query);
  const { skip, take } = getPagination(page);
  const filters = [
    ...(status ? [Prisma.sql`o.status = ${status}::"OpportunityStatus"`] : []),
    ...(type ? [Prisma.sql`o.type = ${type}::"OpportunityType"`] : []),
  ];
  const filtered = filters.length
    ? Prisma.join(filters, " AND ")
    : Prisma.sql`TRUE`;
  // Materialize matching keys once for free text. A rare title should never
  // walk the entire date index looking for enough rows to fill a page.
  const hits = term
    ? Prisma.sql`
    WITH hits AS MATERIALIZED (
      SELECT o.id, o."updatedAt" ${catalog}
        AND ${filtered}
        AND (strpos(lower(o.title), lower(${term})) > 0
          OR strpos(lower(o.specialty), lower(${term})) > 0
          OR strpos(lower(o.location), lower(${term})) > 0
          OR strpos(lower(org.name), lower(${term})) > 0)
    )`
    : Prisma.empty;
  const matchedCount = term
    ? Prisma.sql`(SELECT count(*) FROM hits)`
    : Prisma.sql`count(*) FILTER (WHERE ${filtered})`;
  const source = term
    ? Prisma.sql`FROM hits o`
    : Prisma.sql`${catalog} AND ${filtered}`;
  const [summary] = await prisma.$queryRaw<Summary[]>`
    ${hits}
    SELECT count(*)::int AS "totalCount",
      count(*) FILTER (WHERE o.status='DRAFT')::int AS "draftCount",
      count(*) FILTER (WHERE o.status='PUBLISHED')::int AS "publishedCount",
      (SELECT count(*)::int FROM "PartnerOrganization" WHERE NOT "isSystemPlaceholder") AS "partnerCount",
      ${matchedCount}::int AS "filteredCount",
      ARRAY(SELECT o.id ${source} ORDER BY o."updatedAt" DESC, o.id LIMIT ${take} OFFSET ${skip}) AS ids
    ${catalog}`;
  const { ids, ...counts } = summary;
  const opportunities = ids.length
    ? await prisma.opportunity.findMany({
        where: {
          id: { in: ids },
          visibility: "PUBLIC_DIRECTORY",
          organization: { isSystemPlaceholder: false },
        },
        take,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: {
          id: true,
          title: true,
          type: true,
          specialty: true,
          status: true,
          location: true,
          remoteType: true,
          paidStatus: true,
          deadline: true,
          capacity: true,
          updatedAt: true,
          organization: { select: { name: true } },
        },
      })
    : [];
  return { ...counts, opportunities };
}
