import type { PlacementRequestStatus } from "@/generated/prisma/enums";
import { formatEnumLabel } from "@/lib/placement-requests/validation";

type PlacementRequestStatusBadgeProps = {
  status: PlacementRequestStatus;
};

const statusStyles: Record<PlacementRequestStatus, string> = {
  ASSIGNED: "workspace-info",
  CLOSED: "workspace-neutral",
  NEW: "border-border bg-muted text-muted-foreground",
  OPPORTUNITY_FOUND: "workspace-positive",
  OUTREACH_IN_PROGRESS: "workspace-info",
  PARTNER_CONTACTED: "workspace-neutral",
  PLACED: "workspace-positive",
  RESEARCHING: "workspace-flag",
  STUDENT_REFERRED: "workspace-info",
  WAITING_FOR_PARTNER: "workspace-flag",
};

export function PlacementRequestStatusBadge({
  status,
}: PlacementRequestStatusBadgeProps) {
  return (
    <span
      className={[
        "inline-flex rounded-md border px-2.5 py-1 text-xs font-medium",
        statusStyles[status],
      ].join(" ")}
    >
      {formatEnumLabel(status)}
    </span>
  );
}
