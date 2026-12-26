import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  getPartnerMembershipPage,
  partnerOpportunityWhere,
} from "@/lib/partner/membership";
import { getPagination } from "@/lib/pagination";
import { dashboardSearch, literalContains } from "@/lib/dashboard/search";

export type CatalogChoice = { id: string; label: string };
export type ChoiceCursor = { id: string; direction: "next" | "previous" };
export type ChoicePage = {
  byTitle?: boolean;
  items: CatalogChoice[];
  selected: CatalogChoice | null;
  hasNext: boolean;
  page: number;
  query: string;
};
type Request = { query?: string; page?: number; selectedId?: string };
type Viewer = { role: "admin" } | { role: "partner"; userId: string };

function options(input: Request) {
  const query = dashboardSearch(
    typeof input.query === "string" ? input.query : "",
  );
  const { skip, take, page } = getPagination(input.page ?? 1);
  const selectedId =
    typeof input.selectedId === "string" &&
    input.selectedId.length <= 512 &&
    !input.selectedId.includes("\0")
      ? input.selectedId
      : "";
  return { query, skip, take, page, selectedId };
}

// Exact selections are checked independently of the current alphabetic
// page and with the same permissions. Never accept a client-supplied label.
export async function getOrganizationChoices(
  verifiedOnly: boolean,
  input: Request = {},
): Promise<ChoicePage> {
  const { query, skip, take, page, selectedId } = options(input);
  const scope: Prisma.PartnerOrganizationWhereInput = {
    isSystemPlaceholder: false,
    ...(verifiedOnly ? { verificationStatus: "VERIFIED" as const } : {}),
  };
  const select = { id: true, name: true } as const;
  const [rows, chosen] = await Promise.all([
    prisma.partnerOrganization.findMany({
      where: {
        ...scope,
        ...(query
          ? {
              name: {
                contains: literalContains(query),
                mode: "insensitive" as const,
              },
            }
          : {}),
      },
      select,
      skip,
      take: take + 1,
      orderBy: [{ name: "asc" }, { id: "asc" }],
    }),
    selectedId
      ? prisma.partnerOrganization.findFirst({
          where: { ...scope, id: selectedId },
          select,
        })
      : null,
  ]);
  const choice = (row: (typeof rows)[number]) => ({
    id: row.id,
    label: row.name,
  });
  return {
    query,
    page,
    items: rows.slice(0, take).map(choice),
    selected: chosen ? choice(chosen) : null,
    hasNext: rows.length > take,
  };
}

const adminListings = Prisma.sql`
  FROM "Opportunity" o
  JOIN "PartnerOrganization" org ON org.id = o."organizationId"
  WHERE o.visibility = 'PUBLIC_DIRECTORY' AND NOT org."isSystemPlaceholder"`;

// For sequential browsing seek from the edge of the previous result. The ID
// is an untrusted position, never a permission. Resolve the full title and ID
// from the same scoped snapshot as the result. The bounded prefix makes the
// index usable for long and tied titles without discarding either tie-breaker.
async function adminTitlePage(
  skip: number,
  take: number,
  position?: ChoiceCursor,
): Promise<Pick<ChoicePage, "items" | "hasNext">> {
  const cursor =
    skip > 0 &&
    typeof position?.id === "string" &&
    position.id &&
    position.id.length <= 512 &&
    !position.id.includes("\0") &&
    (position.direction === "next" || position.direction === "previous")
      ? position
      : undefined;
  const reverse = cursor?.direction === "previous";
  const order = reverse
    ? Prisma.sql`left(o.title,96) DESC, o.title DESC, o.id DESC`
    : Prisma.sql`left(o.title,96), o.title, o.id`;
  const seek = cursor
    ? Prisma.sql`AND (left(o.title,96),o.title,o.id) ${reverse ? Prisma.sql`<` : Prisma.sql`>`}
        (SELECT left(o.title,96),o.title,o.id ${adminListings} AND o.id = ${cursor.id})`
    : Prisma.empty;
  const rows = await prisma.$queryRaw<
    { id: string; title: string; name: string }[]
  >`
    SELECT o.id, o.title, org.name ${adminListings} ${seek}
    ORDER BY ${order} LIMIT ${reverse ? take : take + 1} OFFSET ${cursor ? 0 : skip}`;
  // A deleted or newly private anchor yields no rows. Re-read the numbered
  // page, and do the same for an incomplete previous page after edits.
  if (cursor && (!rows.length || (reverse && rows.length < take)))
    return adminTitlePage(skip, take);
  if (reverse) rows.reverse();
  return {
    items: rows
      .slice(0, take)
      .map((row) => ({ id: row.id, label: row.title + " - " + row.name })),
    hasNext: reverse || rows.length > take,
  };
}

export async function getOpportunityChoices(
  viewer: Viewer,
  input: Request & { cursor?: ChoiceCursor } = {},
): Promise<ChoicePage> {
  const { query, skip, take, page, selectedId } = options(input);
  const scope: Prisma.OpportunityWhereInput =
    viewer.role === "admin"
      ? {
          visibility: "PUBLIC_DIRECTORY",
          organization: { isSystemPlaceholder: false },
        }
      : partnerOpportunityWhere(viewer.userId);
  const select = {
    id: true,
    title: true,
    organization: { select: { name: true } },
  } as const;
  const where: Prisma.OpportunityWhereInput = { ...scope };
  if (query) {
    const match = {
      contains: literalContains(query),
      mode: "insensitive" as const,
    };
    where.OR = [{ title: match }, { organization: { name: match } }];
  }
  const choice = (row: {
    id: string;
    title: string;
    organization: { name: string };
  }) => ({
    id: row.id,
    label: row.title + " - " + row.organization.name,
  });
  const byTitle = viewer.role === "admin" && !query;
  const [list, chosen] = await Promise.all([
    byTitle
      ? adminTitlePage(skip, take, input.cursor)
      : prisma.opportunity
          .findMany({
            where,
            select,
            skip,
            take: take + 1,
            orderBy: [{ title: "asc" }, { id: "asc" }],
          })
          .then((rows) => ({
            items: rows.slice(0, take).map(choice),
            hasNext: rows.length > take,
          })),
    selectedId
      ? prisma.opportunity.findFirst({
          where: { ...scope, id: selectedId },
          select,
        })
      : null,
  ]);
  return {
    query,
    page,
    ...list,
    ...(byTitle ? { byTitle: true } : {}),
    selected: chosen ? choice(chosen) : null,
  };
}

export async function getPartnerOrganizationChoices(
  userId: string,
  input: Request = {},
): Promise<ChoicePage> {
  const result = await getPartnerMembershipPage(userId, options(input));
  const choice = (organization: { id: string; name: string }) => ({
    id: organization.id,
    label: organization.name,
  });
  return {
    query: result.query,
    page: result.page,
    hasNext: result.hasNext,
    items: result.items.map(choice),
    selected: result.selected ? choice(result.selected) : null,
  };
}
