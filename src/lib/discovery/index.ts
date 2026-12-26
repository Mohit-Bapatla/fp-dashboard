import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/db/prisma";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { evaluate, type Candidate, type Collection } from "./registry";
import { GradeLevelCode, OpportunityType } from "@/generated/prisma/enums";
import { guides } from "./guides";

// Request-local deduplication only. Propagate database failures to the caller.
export const inventory = cache(async () => {
  const rows: Candidate[] = [];
  const where = studentDirectoryOpportunityWhere();
  const take = 2000;
  for (;;) {
    const page = await prisma.opportunity.findMany({
      where: rows.length
        ? { ...where, id: { gt: rows[rows.length - 1].id } }
        : where,
      orderBy: { id: "asc" },
      take,
      select: {
        id: true,
        organizationId: true,
        type: true,
        state: true,
        country: true,
        remoteType: true,
        paidStatus: true,
        acceptedGradeLevels: true,
      },
    });
    rows.push(...page);
    if (page.length < take) break;
  }
  return evaluate(rows).active;
});

export const findCollection = cache(async (slug: string) =>
  (await inventory()).find((entry) => entry.page.slug === slug),
);

// Repeat the collection criteria in the sample query so a host update cannot
// leak an out-of-scope example and a popular subject cannot overflow SQL binds.
export async function highlights(
  { query }: Collection,
  take: 3 | 12 = 12,
  skip = 0,
) {
  const { location, grade, type, mode, pay } = query;
  const types = Object.values(OpportunityType).filter((t) => t === type);
  const grades = Object.values(GradeLevelCode).filter(
    (g) => grade && (g === grade || g.startsWith(grade + "_")),
  );

  return prisma.opportunity.findMany({
    where: {
      ...studentDirectoryOpportunityWhere(),
      ...(location
        ? {
            country: { in: ["USA", "United States"] },
            state: { in: [location.code, location.name] },
            remoteType: { in: ["In person", "Hybrid"] },
          }
        : {}),
      ...(grade ? { acceptedGradeLevels: { hasSome: grades } } : {}),
      ...(type ? { type: { in: types } } : {}),
      ...(mode ? { remoteType: mode } : {}),
      ...(pay ? { paidStatus: pay } : {}),
    },
    orderBy: [
      { deadline: { sort: "asc", nulls: "last" } },
      { lastVerifiedAt: "desc" },
      { id: "asc" },
    ],
    take,
    skip,
    select: {
      id: true,
      title: true,
      organization: { select: { name: true } },
      location: true,
      remoteType: true,
      paidStatus: true,
      deadline: true,
      availabilityStatus: true,
      city: true,
      lastVerifiedAt: true,
    },
  });
}

export function resourcePaths(): string[] {
  return ["/resources", ...guides.map((g) => "/resources/" + g.slug)];
}
export async function explorePaths(): Promise<string[]> {
  const entries = await inventory();
  return entries.length
    ? ["/explore", ...entries.map((e) => "/explore/" + e.page.slug)]
    : [];
}
export async function discoveryPaths(): Promise<string[]> {
  return [...resourcePaths(), ...(await explorePaths())];
}
