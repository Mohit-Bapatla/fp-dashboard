import type { ApplicationStatus } from "@/generated/prisma/enums";

type PartnerApplicantStatusBadgeProps = {
  status: ApplicationStatus;
};

const statusStyles: Record<ApplicationStatus, string> = {
  ACCEPTED: "workspace-positive",
  DRAFT: "border-border bg-muted text-muted-foreground",
  INTERVIEW: "workspace-info",
  REJECTED: "workspace-caution",
  SUBMITTED: "workspace-info",
  UNDER_REVIEW: "workspace-flag",
  WITHDRAWN: "workspace-neutral",
  SAVED: "border-border bg-muted text-muted-foreground",
  PLANNING: "workspace-neutral",
  PREPARING: "workspace-neutral",
  WAITING_FOR_RECOMMENDATION: "workspace-flag",
  READY_TO_SUBMIT: "workspace-positive",
  WAITLISTED: "workspace-flag",
};

function formatStatus(status: ApplicationStatus) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function PartnerApplicantStatusBadge({
  status,
}: PartnerApplicantStatusBadgeProps) {
  return (
    <span
      className={[
        "inline-flex rounded-md border px-2.5 py-1 text-xs font-medium",
        statusStyles[status],
      ].join(" ")}
    >
      {formatStatus(status)}
    </span>
  );
}
