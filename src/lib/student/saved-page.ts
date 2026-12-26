import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getPagination, getTotalPages } from "@/lib/pagination";
import { savedDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { summarySelect } from "@/lib/student/opportunity-directory";

export function savedWhere(studentProfileId: string) {
  return {
    studentProfileId,
    dismissedAt: null,
    opportunity: savedDirectoryOpportunityWhere(),
  } satisfies Prisma.SavedOpportunityWhereInput;
}

export async function getStudentSavedPage(
  studentProfileId: string | null,
  requestedPage: number,
) {
  if (!studentProfileId)
    return { items: [], page: 1, totalPages: 1, totalCount: 0, alerts: 0 };
  const where = savedWhere(studentProfileId);
  const groups = await prisma.savedOpportunity.groupBy({
    by: ["followReopening"],
    where,
    _count: { _all: true },
  });
  const totalCount = groups.reduce((sum, row) => sum + row._count._all, 0);
  const alerts = groups.find((row) => row.followReopening)?._count._all ?? 0;
  const totalPages = getTotalPages(totalCount);
  const { page, skip, take } = getPagination(
    Math.min(requestedPage, totalPages),
  );
  const items = totalCount
    ? await prisma.savedOpportunity.findMany({
        where,
        skip,
        take,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: {
          followReopening: true,
          opportunity: {
            select: {
              ...summarySelect,
              applicationMethod: true,
              eligibilityRequirements: true,
              status: true,
              verificationStatus: true,
              lastVerifiedAt: true,
            },
          },
        },
      })
    : [];
  return { items, page, totalPages, totalCount, alerts };
}
