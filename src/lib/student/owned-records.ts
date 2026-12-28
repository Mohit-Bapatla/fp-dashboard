import type { Prisma } from "@/generated/prisma/client";

export function savedOpportunityOwnership(
  studentProfileId: string,
  opportunityId: string,
) {
  return { studentProfileId, opportunityId } as const;
}

export function applicationOwnership(
  studentProfileId: string,
  applicationId: string,
) {
  return { id: applicationId, studentProfileId } as const;
}

export function applicationTaskOwnership(
  studentProfileId: string,
  taskId: string,
) {
  return {
    id: taskId,
    application: {
      studentProfileId,
    },
  } as const;
}

// A historic application may still point at a closed public opportunity.
// A private listing is visible only inside its owner's workspace.
export function workspaceOpportunityAccess(
  studentProfileId: string,
): Prisma.OpportunityWhereInput {
  return {
    OR: [
      { visibility: "PUBLIC_DIRECTORY" },
      {
        visibility: "STUDENT_PRIVATE",
        studentOwnerProfileId: studentProfileId,
      },
    ],
  };
}
