import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import { Edit3, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import type {
  OpportunityStatus,
  OpportunityType,
} from "@/generated/prisma/enums";
import { SubmitAction } from "./submit-action";
import { statusLabel } from "./overview";
import { RecordActions } from "./record-actions";
import { RecordTable, type RecordColumn } from "./record-table";

export type DashboardListing = {
  id: string;
  title: string;
  type: OpportunityType;
  status: OpportunityStatus;
  deadline: Date | null;
  capacity: number | null;
  updatedAt: Date;
  organization: { name: string };
  specialty?: string | null;
  location?: string | null;
  paidStatus?: string | null;
  remoteType?: string | null;
  _count?: { applications: number };
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});
export const listingStatusTone: Record<OpportunityStatus, string> = {
  PUBLISHED: "workspace-positive",
  ARCHIVED: "workspace-neutral",
  CLOSED: "workspace-neutral",
  REJECTED: "workspace-caution",
  PENDING_APPROVAL: "workspace-flag",
  DRAFT: "workspace-neutral",
};

export function ListingAction({
  action,
  disabled,
  icon: Icon,
  label,
  opportunityId,
  title,
  explanation,
  redirectTo,
}: {
  action: (formData: FormData) => void | Promise<void>;
  disabled: boolean;
  icon: LucideIcon;
  label: string;
  opportunityId: string;
  title: string;
  explanation: string;
  redirectTo: string;
}) {
  return (
    <form action={action}>
      <input name="opportunityId" type="hidden" value={opportunityId} />
      <input name="redirectTo" type="hidden" value={redirectTo} />
      <SubmitAction
        disabled={disabled}
        pendingLabel="Updating…"
        className=""
        review={{
          heading: label + "?",
          subject: title,
          explanation,
          confirm: label,
          destructive:
            label === "Archive opportunity" || label === "Close opportunity",
        }}
      >
        <Icon aria-hidden size={16} /> {label}
      </SubmitAction>
    </form>
  );
}

export function ListingTable<Row extends DashboardListing>({
  listings,
  role,
  actions,
}: {
  listings: Row[];
  role: "admin" | "partner";
  actions?: (row: Row) => ReactNode;
}) {
  const editPath = (id: string) =>
    `/dashboard/${role}/opportunities/${id}/edit`;
  const partner = role === "partner";
  const columns: RecordColumn<Row>[] = [
    {
      label: "Opportunity",
      render: (row) => (
        <>
          <Link href={editPath(row.id)} prefetch={false}>
            {row.title}
          </Link>
          <p>
            {[
              statusLabel(row.type),
              row.specialty,
              row.location,
              row.remoteType,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p>
            {!partner && (row.paidStatus || "Paid status not set") + " · "}
            Capacity {row.capacity ?? "not set"}
          </p>
        </>
      ),
    },
    {
      label: partner ? "Organization" : "Partner",
      width: "19%",
      render: (row) => row.organization.name,
    },
    {
      label: "Status",
      width: "8rem",
      render: (row) => (
        <span className={`workspace-badge ${listingStatusTone[row.status]}`}>
          {statusLabel(row.status)}
        </span>
      ),
    },
    {
      label: "Deadline",
      width: "8rem",
      render: (row) => (
        <>
          {row.deadline ? formatOfficialDeadline(row.deadline) : "Not set"}
          <p>Updated {dateFormatter.format(row.updatedAt)}</p>
        </>
      ),
    },
  ];
  if (partner)
    columns.push({
      label: "Applications",
      width: "7.3rem",
      render: (row) => (
        <Link
          className="inline-flex min-h-11 items-center underline"
          href={`/dashboard/partner/applicants?opportunityId=${row.id}`}
          prefetch={false}
        >
          {row._count?.applications ?? "View"}
          <span className="sr-only"> applications for {row.title}</span>
        </Link>
      ),
    });
  if (actions)
    columns.splice(1, 0, {
      label: "Actions",
      width: "8.2rem",
      render: (row) => (
        <RecordActions key={row.status} title={row.title}>
          <Link href={editPath(row.id)} prefetch={false}>
            <Edit3 aria-hidden size={16} />
            {partner ? "View or edit opportunity" : "Edit opportunity"}
          </Link>
          {actions(row)}
        </RecordActions>
      ),
    });
  return (
    <RecordTable
      label={partner ? "Organization opportunities" : "Directory opportunities"}
      rows={listings}
      columns={columns}
    />
  );
}
