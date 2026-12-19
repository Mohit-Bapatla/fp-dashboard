import type { ApplicationStatus } from "@/generated/prisma/enums";

type StudentApplicationStatusBadgeProps = {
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

export function StudentApplicationStatusBadge({
  status,
}: StudentApplicationStatusBadgeProps) {
  return (
    <span
      className={[
        "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium",
        statusStyles[status],
      ].join(" ")}
    >
      {formatStatus(status)}
    </span>
  );
}
