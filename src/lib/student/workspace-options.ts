import "server-only";
import { createHash } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getPagination } from "@/lib/pagination";

export type WorkspaceOption = { id: string; label: string; updatedAt?: Date };
export type WorkspaceOptions = {
  items: WorkspaceOption[];
  selected: WorkspaceOption | null;
  hasNext: boolean;
  page: number;
};
export type WorkspaceOptionQuery = {
  kind: "application" | "resume";
  page: number;
  search: string;
};
export const emptyWorkspaceOptions: WorkspaceOptions = {
  items: [],
  selected: null,
  hasNext: false,
  page: 1,
};

// The digest detects a stale tab after an account switch. It does not supply
// authorization. Every read derives the owner from the active session.
export function workspaceViewer(userId: string, profileId: string) {
  return createHash("sha256")
    .update(JSON.stringify(["student-workspace", userId, profileId]))
    .digest("hex");
}

export async function readWorkspaceOptions(
  studentProfileId: string,
  { kind, page, search }: WorkspaceOptionQuery,
  selectedId?: string | null,
  db: Pick<Prisma.TransactionClient, "application" | "resume"> = prisma,
): Promise<WorkspaceOptions> {
  const pagination = getPagination(page);
  const text = search.trim().replace(/[\\%_]/g, "\\$&");
  const contains = { contains: text, mode: "insensitive" as const };
  // Pin a saved selection even when it is older than the first page.
  const read = async (id?: string): Promise<WorkspaceOption[]> => {
    const paging = id
      ? { take: 1, skip: 0 }
      : { take: pagination.take + 1, skip: pagination.skip };
    if (kind === "resume") {
      const rows = await db.resume.findMany({
        where: {
          studentProfileId,
          ...(id ? { id } : text ? { fileName: contains } : {}),
        },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: { fileName: true, id: true, updatedAt: true },
        ...paging,
      });
      return rows.map(({ id, fileName, updatedAt }) => ({
        id,
        label: fileName,
        updatedAt,
      }));
    }
    const rows = await db.application.findMany({
      where: {
        studentProfileId,
        ...(id ? { id } : {}),
        opportunity: {
          OR: [
            { visibility: "PUBLIC_DIRECTORY" },
            {
              visibility: "STUDENT_PRIVATE",
              studentOwnerProfileId: studentProfileId,
            },
          ],
          ...(!id && text
            ? {
                AND: [
                  {
                    OR: [
                      { title: contains },
                      { studentOrganizationName: contains },
                      {
                        studentOrganizationName: null,
                        organization: { name: contains },
                      },
                    ],
                  },
                ],
              }
            : {}),
        },
      },
      orderBy: [{ lastActivityAt: "desc" }, { id: "asc" }],
      select: {
        id: true,
        opportunity: {
          select: {
            studentOrganizationName: true,
            title: true,
            organization: { select: { name: true } },
          },
        },
      },
      ...paging,
    });
    return rows.map(({ id, opportunity: listing }) => ({
      id,
      label:
        listing.title +
        " - " +
        (listing.studentOrganizationName ?? listing.organization.name),
    }));
  };
  const rows = await read();
  const items = rows.slice(0, pagination.take);
  const selected =
    selectedId && selectedId.length <= 256 && !selectedId.includes("\0")
      ? (items.find((row) => row.id === selectedId) ??
        (await read(selectedId))[0] ??
        null)
      : null;
  return {
    items,
    selected,
    hasNext: rows.length > items.length,
    page: pagination.page,
  };
}
