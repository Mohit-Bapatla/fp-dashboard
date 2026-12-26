import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { dashboardSearch, literalContains } from "@/lib/dashboard/search";
import { getPagination } from "@/lib/pagination";

function requireActor(userId: string) {
  // Never let Prisma omit an undefined userId and match any member.
  if (!userId?.trim()) throw new Error("A signed-in partner is required.");
  return userId;
}

// Every query checks current membership at the database, including updates.
// The account is always the result of assertPartnerAccess, never a form field.
export function partnerOrganizationWhere(userId: string) {
  return {
    isSystemPlaceholder: false,
    members: { some: { userId: requireActor(userId) } },
  } satisfies Prisma.PartnerOrganizationWhereInput;
}

export function partnerOpportunityWhere(userId: string) {
  return {
    visibility: "PUBLIC_DIRECTORY",
    organization: partnerOrganizationWhere(userId),
  } satisfies Prisma.OpportunityWhereInput;
}

export function partnerMembershipSql(userId: string) {
  return Prisma.sql`EXISTS (
    SELECT FROM "PartnerMember" m
    WHERE m."organizationId" = o."organizationId" AND m."userId" = ${requireActor(userId)}
  )`;
}

const orderBy: Prisma.PartnerMemberOrderByWithRelationInput[] = [
  { isPrimary: "desc" },
  { createdAt: "asc" },
  { id: "asc" },
];

export async function getPartnerOverview(userId: string) {
  const where = {
    userId: requireActor(userId),
    organization: { isSystemPlaceholder: false },
  };
  const [organizationCount, primary] = await Promise.all([
    prisma.partnerMember.count({ where }),
    prisma.partnerMember.findFirst({
      where,
      orderBy,
      select: {
        organization: {
          select: {
            id: true,
            name: true,
            type: true,
            website: true,
            contactEmail: true,
            description: true,
            location: true,
            city: true,
            state: true,
            country: true,
            verificationStatus: true,
            status: true,
            specialtyAreas: true,
          },
        },
      },
    }),
  ]);
  return {
    organizationCount,
    primaryOrganization: primary?.organization ?? null,
  };
}

export async function getPartnerMembershipPage(
  userId: string,
  input: {
    page?: number;
    query?: string;
    excludeId?: string;
    selectedId?: string;
  } = {},
) {
  const { skip, take, page } = getPagination(input.page ?? 1);
  const query = dashboardSearch(
    typeof input.query === "string" ? input.query : "",
  );
  const scope = {
    userId: requireActor(userId),
    organization: { isSystemPlaceholder: false },
  };
  const select = {
    organization: {
      select: { id: true, name: true, verificationStatus: true },
    },
  } as const;
  const [links, chosen] = await Promise.all([
    prisma.partnerMember.findMany({
      where: {
        userId: scope.userId,
        ...(input.excludeId
          ? { organizationId: { not: input.excludeId } }
          : {}),
        organization: {
          ...scope.organization,
          ...(query
            ? {
                name: {
                  contains: literalContains(query),
                  mode: "insensitive" as const,
                },
              }
            : {}),
        },
      },
      select,
      orderBy,
      skip,
      take: take + 1,
    }),
    input.selectedId
      ? prisma.partnerMember.findFirst({
          where: { ...scope, organizationId: input.selectedId },
          select,
        })
      : null,
  ]);
  return {
    page,
    query,
    hasNext: links.length > take,
    items: links.slice(0, take).map((link) => link.organization),
    selected: chosen?.organization ?? null,
  };
}

// A record can become inaccessible after a form opens or between the read
// and a nested connect. Only the missing-record case is a normal stale form.
export async function whenPartnerRecordExists<T>(
  write: Promise<T>,
): Promise<T | null> {
  try {
    return await write;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    )
      return null;
    throw error;
  }
}
