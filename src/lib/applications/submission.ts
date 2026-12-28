import type { Prisma } from "@/generated/prisma/client";
import type { ApplicationStatus } from "@/generated/prisma/enums";

// A student can create a workspace on a public listing without submitting it.
// The review queue must never treat a saved listing or a draft as an applicant.
export const submittedStatuses: ApplicationStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "INTERVIEW",
  "WAITLISTED",
  "ACCEPTED",
  "REJECTED",
  "WITHDRAWN",
];

// Keep the status requirement inside AND so a narrower status filter cannot
// overwrite it. The opportunity and organization scopes apply alongside it.
export const submittedApplicationScope = {
  submittedAt: { not: null },
  AND: [{ status: { in: submittedStatuses } }],
} satisfies Prisma.ApplicationWhereInput;

export function hasBeenSubmitted(record: {
  status: ApplicationStatus;
  submittedAt: Date | null;
}) {
  return (
    record.submittedAt != null && submittedStatuses.includes(record.status)
  );
}

// Counts for a reporting period belong to the submission date. A draft
// may have been created weeks earlier and reviewed in a later period.
export function submissionsSince(cutoff: Date | null) {
  return {
    ...submittedApplicationScope,
    ...(cutoff ? { submittedAt: { gte: cutoff } } : {}),
  } satisfies Prisma.ApplicationWhereInput;
}
