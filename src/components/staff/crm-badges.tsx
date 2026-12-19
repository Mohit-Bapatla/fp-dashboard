import type {
  OutreachTaskStatus,
  PartnerStatus,
} from "@/generated/prisma/enums";
import {
  formatEnumLabel,
  type OutreachTaskPriority,
} from "@/lib/staff/crm-validation";

const partnerStatusStyles: Record<PartnerStatus, string> = {
  CONTACTED: "workspace-info",
  FOLLOW_UP_NEEDED: "workspace-flag",
  INTERESTED: "workspace-info",
  MEETING_SCHEDULED: "workspace-neutral",
  NOT_CONTACTED: "border-border bg-muted text-muted-foreground",
  NO_RESPONSE: "workspace-neutral",
  PARTNERED: "workspace-positive",
  PAUSED: "workspace-neutral",
  REJECTED: "workspace-caution",
};

const taskStatusStyles: Record<OutreachTaskStatus, string> = {
  BLOCKED: "workspace-caution",
  COMPLETED: "workspace-positive",
  IN_PROGRESS: "workspace-info",
  NOT_STARTED: "border-border bg-muted text-muted-foreground",
  WAITING: "workspace-flag",
};

const taskPriorityStyles: Record<OutreachTaskPriority, string> = {
  HIGH: "workspace-flag",
  LOW: "workspace-neutral",
  NORMAL: "border-border bg-muted text-muted-foreground",
  URGENT: "workspace-caution",
};

export function PartnerStatusBadge({ status }: { status: PartnerStatus }) {
  return (
    <span
      className={[
        "inline-flex rounded-md border px-2.5 py-1 text-xs font-medium",
        partnerStatusStyles[status],
      ].join(" ")}
    >
      {formatEnumLabel(status)}
    </span>
  );
}

export function OutreachTaskStatusBadge({
  status,
}: {
  status: OutreachTaskStatus;
}) {
  return (
    <span
      className={[
        "inline-flex rounded-md border px-2.5 py-1 text-xs font-medium",
        taskStatusStyles[status],
      ].join(" ")}
    >
      {formatEnumLabel(status)}
    </span>
  );
}

export function OutreachTaskPriorityBadge({
  priority,
}: {
  priority: OutreachTaskPriority;
}) {
  return (
    <span
      className={[
        "inline-flex rounded-md border px-2.5 py-1 text-xs font-medium",
        taskPriorityStyles[priority],
      ].join(" ")}
    >
      {priority}
    </span>
  );
}
