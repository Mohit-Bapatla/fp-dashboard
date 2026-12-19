import { RecordTable } from "@/components/dashboard/record-table";
import { Search } from "lucide-react";

import { EmptyState } from "@/components/dashboard/empty-state";
import type { PartnerStatus } from "@/generated/prisma/enums";

export type AdminPartnerListItem = {
  id: string;
  name: string;
  status: PartnerStatus;
  type: string | null;
  location: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  contactEmail: string | null;
  createdAt: Date;
  memberCount: number;
  opportunityCount: number;
  applicationCount: number;
};

type AdminPartnerListProps = {
  partners: AdminPartnerListItem[];
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function statusClassName(status: PartnerStatus) {
  switch (status) {
    case "PARTNERED":
      return "workspace-positive";
    case "INTERESTED":
    case "MEETING_SCHEDULED":
      return "workspace-info";
    case "FOLLOW_UP_NEEDED":
    case "CONTACTED":
      return "workspace-flag";
    case "REJECTED":
    case "NO_RESPONSE":
      return "workspace-caution";
    case "PAUSED":
      return "workspace-neutral";
    case "NOT_CONTACTED":
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}

function getLocation(partner: AdminPartnerListItem) {
  return (
    partner.location ||
    [partner.city, partner.state, partner.country].filter(Boolean).join(", ") ||
    "Not provided"
  );
}

export function AdminPartnerList({ partners }: AdminPartnerListProps) {
  if (partners.length === 0) {
    return (
      <EmptyState
        description="No partner organizations match the current filters. Clear the filters to return to the full partner list."
        icon={Search}
        title="No partners found"
      />
    );
  }

  return (
    <RecordTable
      label="Partner organizations"
      rows={partners}
      columns={[
        {
          label: "Organization",
          width: "31%",
          render: (partner) => (
            <>
              <strong>{partner.name}</strong>
              <p>{partner.contactEmail ?? "No contact email"}</p>
              <p>Added {formatDate(partner.createdAt)}</p>
            </>
          ),
        },
        {
          label: "Type and location",
          render: (partner) => (
            <>
              {partner.type || "Type not provided"}
              <p>{getLocation(partner)}</p>
            </>
          ),
        },
        {
          label: "Status",
          width: "9rem",
          render: ({ status }) => (
            <span className={"workspace-badge " + statusClassName(status)}>
              {formatEnumLabel(status)}
            </span>
          ),
        },
        {
          label: "Members",
          width: "6.5rem",
          render: (partner) => partner.memberCount,
        },
        {
          label: "Listings",
          width: "6.1rem",
          render: (partner) => partner.opportunityCount,
        },
        {
          label: "Applications",
          width: "7.8rem",
          render: (partner) => partner.applicationCount,
        },
      ]}
    />
  );
}
