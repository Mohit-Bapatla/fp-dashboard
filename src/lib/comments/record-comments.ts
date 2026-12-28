import "server-only";
import { createHash } from "node:crypto";
import {
  readCommentWindows,
  recordBatchSize,
  validCommentCursor,
  type CommentCursor,
  type RecordCommentView,
} from "@/lib/comments/comment-window";
export type { RecordCommentView } from "@/lib/comments/comment-window";
import {
  hasBeenSubmitted,
  submittedApplicationScope,
} from "@/lib/applications/submission";

import { auth } from "@clerk/nextjs/server";

import type {
  RecordCommentEntityType,
  RecordCommentVisibility,
  UserRole,
} from "@/generated/prisma/enums";
import { prisma } from "@/lib/db/prisma";

export type RecordCommentThread = {
  allowedVisibilities: RecordCommentVisibility[];
  comments: RecordCommentView[];
  historyViewer?: string;
};

type RecordCommentAccess = {
  canCreate: RecordCommentVisibility[];
  canView: RecordCommentVisibility[];
};

const staffRoles: UserRole[] = ["STAFF", "ADMIN", "SUPER_ADMIN"];

function isStaffRole(role: UserRole) {
  return staffRoles.includes(role);
}

async function getCurrentUser() {
  const { userId } = await auth();

  if (!userId) {
    return null;
  }

  return prisma.user.findUnique({
    where: {
      clerkUserId: userId,
    },
    select: {
      id: true,
      role: true,
    },
  });
}

type Viewer = { id: string; role: UserRole };

function staffAccess(): RecordCommentAccess {
  return {
    canCreate: ["INTERNAL", "PARTNER_VISIBLE", "STUDENT_VISIBLE"],
    canView: ["INTERNAL", "PARTNER_VISIBLE", "STUDENT_VISIBLE"],
  };
}

// Keep read and write checks on the same policy. When listing applications,
// select membership for the current viewer only, never an entire roster.
async function getRecordAccess(
  user: Viewer,
  entityType: RecordCommentEntityType,
  ids: string[],
) {
  const access = new Map<string, RecordCommentAccess>();
  if (ids.length === 0) return access;
  if (isStaffRole(user.role)) {
    if (entityType === "APPLICATION") {
      const visible = await prisma.application.findMany({
        where: {
          id: { in: ids },
          ...submittedApplicationScope,
          opportunity: {
            visibility: "PUBLIC_DIRECTORY",
            organization: { isSystemPlaceholder: false },
          },
        },
        select: { id: true },
      });
      for (const { id } of visible) access.set(id, staffAccess());
    } else {
      for (const id of ids) access.set(id, staffAccess());
    }
    return access;
  }

  if (entityType === "APPLICATION") {
    const applications = await prisma.application.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        submittedAt: true,
        status: true,
        opportunity: {
          select: {
            visibility: true,
            organization: {
              select: {
                isSystemPlaceholder: true,
                members: {
                  where: { userId: user.id },
                  take: 1,
                  select: { userId: true },
                },
              },
            },
          },
        },
        studentProfile: { select: { userId: true } },
      },
    });
    for (const application of applications) {
      const { id, opportunity, studentProfile } = application;
      if (studentProfile.userId === user.id) {
        access.set(id, {
          canCreate: ["STUDENT_VISIBLE"],
          canView: ["STUDENT_VISIBLE"],
        });
      } else if (
        hasBeenSubmitted(application) &&
        opportunity.visibility === "PUBLIC_DIRECTORY" &&
        !opportunity.organization.isSystemPlaceholder &&
        opportunity.organization.members.some(
          (member) => member.userId === user.id,
        )
      ) {
        access.set(id, {
          canCreate: ["PARTNER_VISIBLE"],
          canView: ["PARTNER_VISIBLE", "STUDENT_VISIBLE"],
        });
      }
    }
    return access;
  }

  const partnerOrganization = {
    select: {
      members: {
        where: { userId: user.id },
        take: 1,
        select: { userId: true },
      },
    },
  };
  const where = { id: { in: ids } };
  const rows: {
    id: string;
    studentProfile?: { userId: string };
    partnerOrganization: { members: { userId: string }[] } | null;
  }[] =
    entityType === "PLACEMENT_REQUEST"
      ? await prisma.placementRequest.findMany({
          where,
          select: {
            id: true,
            partnerOrganization,
            studentProfile: { select: { userId: true } },
          },
        })
      : await prisma.outreachTask.findMany({
          where,
          select: { id: true, partnerOrganization },
        });
  for (const record of rows) {
    if (record.studentProfile?.userId === user.id) {
      access.set(record.id, {
        canCreate: ["STUDENT_VISIBLE"],
        canView: ["STUDENT_VISIBLE"],
      });
    } else if (
      record.partnerOrganization?.members.some(
        (member) => member.userId === user.id,
      )
    ) {
      access.set(record.id, {
        canCreate: ["PARTNER_VISIBLE"],
        canView: ["PARTNER_VISIBLE"],
      });
    }
  }
  return access;
}

export function emptyCommentThread(): RecordCommentThread {
  return { allowedVisibilities: [], comments: [] };
}

function historyViewer(
  user: Viewer,
  type: RecordCommentEntityType,
  id: string,
  permission: RecordCommentAccess,
) {
  // Detect a stale tab or changed audience. Never grant access with this key.
  return createHash("sha256")
    .update(
      JSON.stringify([
        "comment-history",
        user.id,
        user.role,
        type,
        id,
        permission.canView,
      ]),
    )
    .digest("hex");
}

// Scope this lookup to the current server render. A queue can contain records
// with different audiences, so each visibility is bound to its own ID set.
export async function getRecordCommentLookup(
  entityType: RecordCommentEntityType,
  records: readonly { id: string }[],
): Promise<(entityId: string) => RecordCommentThread> {
  if (!records.length) return emptyCommentThread;
  const user = await getCurrentUser();
  if (!user) return emptyCommentThread;
  const ids = [...new Set(records.map((record) => record.id))];
  const threads = new Map<string, RecordCommentThread>();
  for (let index = 0; index < ids.length; index += recordBatchSize) {
    const access = await getRecordAccess(
      user,
      entityType,
      ids.slice(index, index + recordBatchSize),
    );
    const windows = await readCommentWindows(entityType, access);
    for (const [id, permission] of access) {
      const window = windows.get(id);
      threads.set(id, {
        allowedVisibilities: permission.canCreate,
        comments: window?.comments ?? [],
        ...(window?.hasOlder
          ? { historyViewer: historyViewer(user, entityType, id, permission) }
          : {}),
      });
    }
  }
  return (id) => threads.get(id) ?? emptyCommentThread();
}

export async function getAdjacentCommentWindow(
  entityType: RecordCommentEntityType,
  entityId: string,
  viewer: string,
  cursor: CommentCursor,
) {
  if (
    !["APPLICATION", "PLACEMENT_REQUEST", "OUTREACH_TASK"].includes(
      entityType,
    ) ||
    typeof entityId !== "string" ||
    !entityId ||
    entityId.length > 256 ||
    entityId.includes("\0") ||
    typeof viewer !== "string" ||
    viewer.length !== 64 ||
    !validCommentCursor(cursor)
  )
    return null;
  const user = await getCurrentUser();
  if (!user) return null;
  const access = await getRecordAccess(user, entityType, [entityId]);
  const permission = access.get(entityId);
  if (
    !permission ||
    historyViewer(user, entityType, entityId, permission) !== viewer
  )
    return null;
  // Staff list rows have already proved record existence. A continuation is
  // independent of that list, and must also handle a deleted assignment.
  if (isStaffRole(user.role) && entityType !== "APPLICATION") {
    const lookup = { where: { id: entityId }, select: { id: true } };
    const record =
      entityType === "PLACEMENT_REQUEST"
        ? await prisma.placementRequest.findUnique(lookup)
        : await prisma.outreachTask.findUnique(lookup);
    if (!record) return null;
  }
  const page = await readCommentWindows(entityType, access, cursor);
  return page.get(entityId) ?? null;
}

export async function assertCanCreateRecordComment({
  entityId,
  entityType,
  visibility,
}: {
  entityId: string;
  entityType: RecordCommentEntityType;
  visibility: RecordCommentVisibility;
}) {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const access = await getRecordAccess(user, entityType, [entityId]);
  if (!access.get(entityId)?.canCreate.includes(visibility)) {
    return null;
  }

  return user;
}
