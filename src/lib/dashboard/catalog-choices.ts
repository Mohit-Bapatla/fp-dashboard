import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getPagination } from "@/lib/pagination";
import { dashboardSearch, literalContains } from "@/lib/dashboard/search";

export type CatalogChoice = { id: string; label: string };
export type ChoicePage = {
  items: CatalogChoice[];
  selected: CatalogChoice | null;
  hasNext: boolean;
  page: number;
  query: string;
};
type Request = { query?: string; page?: number; selectedId?: string };
type Viewer = { role: "admin" } | { role: "partner"; clerkUserId: string };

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

export async function getOpportunityChoices(
  viewer: Viewer,
  input: Request = {},
): Promise<ChoicePage> {
  const { query, skip, take, page, selectedId } = options(input);
  if (viewer.role === "partner" && !viewer.clerkUserId) {
    return { query, page, items: [], selected: null, hasNext: false };
  }
  const scope: Prisma.OpportunityWhereInput = {
    visibility: "PUBLIC_DIRECTORY",
    organization: {
      isSystemPlaceholder: false,
      ...(viewer.role === "partner"
        ? { members: { some: { user: { clerkUserId: viewer.clerkUserId } } } }
        : {}),
    },
  };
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
  // A plain alphabetical page can start at a bounded prefix index. Use
  // the membership-scoped Prisma query for every partner and every search.
  const [rows, chosen] = await Promise.all([
    viewer.role === "admin" && !query
      ? prisma.$queryRaw<
          Array<{ id: string; title: string; organization: { name: string } }>
        >`
          SELECT chosen.id, chosen.title, json_build_object('name', chosen.name) AS organization
          FROM (SELECT o.id, o.title, org.name
          FROM "Opportunity" o
          JOIN "PartnerOrganization" org ON org.id = o."organizationId"
          WHERE o.visibility = 'PUBLIC_DIRECTORY' AND NOT org."isSystemPlaceholder"
          ORDER BY left(o.title,96), o.title, o.id LIMIT ${take + 1} OFFSET ${skip}) chosen
          ORDER BY left(chosen.title,96), chosen.title, chosen.id`
      : prisma.opportunity.findMany({
          where,
          select,
          skip,
          take: take + 1,
          orderBy: [{ title: "asc" }, { id: "asc" }],
        }),
    selectedId
      ? prisma.opportunity.findFirst({
          where: { ...scope, id: selectedId },
          select,
        })
      : null,
  ]);
  const choice = (row: (typeof rows)[number]) => ({
    id: row.id,
    label: row.title + " - " + row.organization.name,
  });
  return {
    query,
    page,
    items: rows.slice(0, take).map(choice),
    selected: chosen ? choice(chosen) : null,
    hasNext: rows.length > take,
  };
}
