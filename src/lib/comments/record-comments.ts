import "server-only";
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

export type RecordCommentView = {
  author: {
    email: string;
    firstName: string | null;
    lastName: string | null;
    role: UserRole;
  } | null;
  body: string;
  createdAt: Date;
  id: string;
  visibility: RecordCommentVisibility;
};

export type RecordCommentThread = {
  allowedVisibilities: RecordCommentVisibility[];
  comments: RecordCommentView[];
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

  await Promise.all(
    ids.map(async (id) => {
      const permission = await getAssignmentAccess(entityType, id, user.id);
      if (permission.canView.length) access.set(id, permission);
    }),
  );
  return access;
}

async function getAssignmentAccess(
  entityType: "PLACEMENT_REQUEST" | "OUTREACH_TASK",
  entityId: string,
  userId: string,
): Promise<RecordCommentAccess> {
  if (entityType === "PLACEMENT_REQUEST") {
    const request = await prisma.placementRequest.findUnique({
      where: {
        id: entityId,
      },
      select: {
        partnerOrganization: {
          select: {
            members: {
              select: {
                userId: true,
              },
            },
          },
        },
        studentProfile: {
          select: {
            userId: true,
          },
        },
      },
    });

    if (!request) {
      return { canCreate: [], canView: [] };
    }

    if (request.studentProfile.userId === userId) {
      return {
        canCreate: ["STUDENT_VISIBLE"],
        canView: ["STUDENT_VISIBLE"],
      };
    }

    const partnerMemberIds =
      request.partnerOrganization?.members.map((member) => member.userId) ?? [];

    if (partnerMemberIds.includes(userId)) {
      return {
        canCreate: ["PARTNER_VISIBLE"],
        canView: ["PARTNER_VISIBLE"],
      };
    }
  }

  if (entityType === "OUTREACH_TASK") {
    const task = await prisma.outreachTask.findUnique({
      where: {
        id: entityId,
      },
      select: {
        partnerOrganization: {
          select: {
            members: {
              select: {
                userId: true,
              },
            },
          },
        },
      },
    });

    const partnerMemberIds =
      task?.partnerOrganization?.members.map((member) => member.userId) ?? [];

    if (partnerMemberIds.includes(userId)) {
      return {
        canCreate: ["PARTNER_VISIBLE"],
        canView: ["PARTNER_VISIBLE"],
      };
    }
  }

  return {
    canCreate: [],
    canView: [],
  };
}

export function emptyCommentThread(): RecordCommentThread {
  return { allowedVisibilities: [], comments: [] };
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
  const access = await getRecordAccess(user, entityType, [
    ...new Set(records.map((record) => record.id)),
  ]);
  if (!access.size) return emptyCommentThread;

  const byVisibility = new Map<RecordCommentVisibility, string[]>();
  const threads = new Map<string, RecordCommentThread>();
  for (const [id, permission] of access) {
    threads.set(id, {
      allowedVisibilities: permission.canCreate,
      comments: [],
    });
    for (const visibility of permission.canView) {
      const allowed = byVisibility.get(visibility) ?? [];
      allowed.push(id);
      byVisibility.set(visibility, allowed);
    }
  }
  if (byVisibility.size) {
    const comments = await prisma.recordComment.findMany({
      where: {
        entityType,
        OR: Array.from(byVisibility, ([visibility, ids]) => ({
          visibility,
          entityId: { in: ids },
        })),
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        entityId: true,
        author: {
          select: { email: true, firstName: true, lastName: true, role: true },
        },
        body: true,
        createdAt: true,
        id: true,
        visibility: true,
      },
    });
    for (const { entityId, ...comment } of comments) {
      if (access.get(entityId)?.canView.includes(comment.visibility))
        threads.get(entityId)?.comments.push(comment);
    }
  }
  return (id) => threads.get(id) ?? emptyCommentThread();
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
