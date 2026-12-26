import Link from "next/link";
import { institutionStage } from "@/lib/partner/pipeline";
import { isSafeExternalUrl } from "@/lib/security/safe-url";
import type { PartnerVerificationStatus } from "@/generated/prisma/enums";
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
  website: string | null;
  focus: string;
  verificationStatus: PartnerVerificationStatus;
  lastContactedAt: Date | null;
  nextFollowUpAt: Date | null;
  livePartnerOffer: boolean;
  tasks: {
    title: string;
    status: string;
    dueAt: Date | null;
    completedAt: Date | null;
  }[];
  listings: { id: string; title: string }[];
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
        description="Clear the filters to see all organizations."
        icon={Search}
        title="No organizations found"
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
              {isSafeExternalUrl(partner.website) && partner.website && (
                <p>
                  <a
                    className="underline"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={partner.website}
                  >
                    Host website
                    <span className="sr-only"> for {partner.name}</span>
                  </a>
                </p>
              )}
              <details className="workspace-disclosure mt-2 font-sans tracking-normal">
                <summary className="text-primary">
                  Programs and outreach
                  <span className="sr-only"> for {partner.name}</span>
                </summary>
                <p>Added {formatDate(partner.createdAt)}</p>
                <p>{partner.focus || "No departments recorded"}</p>
                <p>
                  Last contact ·{" "}
                  {partner.lastContactedAt
                    ? formatDate(partner.lastContactedAt)
                    : "Unrecorded"}
                </p>
                <p>
                  Follow up ·{" "}
                  {partner.nextFollowUpAt
                    ? formatDate(partner.nextFollowUpAt)
                    : "Unscheduled"}
                </p>
                {partner.tasks.map((t, i) => (
                  <p key={i}>
                    {t.title} · {formatEnumLabel(t.status)}{" "}
                    {t.completedAt
                      ? formatDate(t.completedAt)
                      : t.dueAt
                        ? formatDate(t.dueAt)
                        : ""}
                  </p>
                ))}
                {partner.listings.map((l) => (
                  <p key={l.id}>
                    <Link
                      href={"/dashboard/admin/opportunities/" + l.id + "/edit"}
                      prefetch={false}
                      className="underline"
                    >
                      {l.title}
                    </Link>
                  </p>
                ))}
                {partner.opportunityCount > partner.listings.length && (
                  <Link
                    href={
                      "/dashboard/admin/opportunities?q=" +
                      encodeURIComponent(partner.name)
                    }
                  >
                    Search all programs
                  </Link>
                )}
              </details>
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
          render: (partner) => (
            <>
              <span
                className={"workspace-badge " + statusClassName(partner.status)}
              >
                {formatEnumLabel(partner.status)}
              </span>
              <p>{institutionStage(partner)}</p>
              <p>Host · {formatEnumLabel(partner.verificationStatus)}</p>
            </>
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
