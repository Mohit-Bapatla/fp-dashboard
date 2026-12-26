import { SubmitAction } from "@/components/dashboard/submit-action";
import { Building2, CalendarDays, Search } from "lucide-react";
import Link from "next/link";

import { updatePartnerOutreach } from "@/app/dashboard/staff/crm-actions";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PartnerStatusBadge } from "@/components/staff/crm-badges";
import type { PartnerStatus } from "@/generated/prisma/enums";
import {
  formatDateInput,
  formatEnumLabel,
  partnerStatusOptions,
} from "@/lib/staff/crm-validation";

export type StaffPartnerCrmItem = {
  id: string;
  contactEmail: string | null;
  createdAt: Date;
  description: string | null;
  lastContactedAt: Date | null;
  location: string | null;
  name: string;
  nextFollowUpAt: Date | null;
  status: PartnerStatus;
  type: string | null;
  _count: {
    outreachContacts: number;
    outreachTasks: number;
    opportunities: number;
  };
};

type StaffPartnerCrmListProps = {
  partners: StaffPartnerCrmItem[];
  redirectTo: string;
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(value);
}

function formatCount(count: number, label: string) {
  return count.toLocaleString("en-US") + " " + label + (count === 1 ? "" : "s");
}

export function StaffPartnerCrmList({
  partners,
  redirectTo,
}: StaffPartnerCrmListProps) {
  if (partners.length === 0) {
    return (
      <EmptyState
        description="Try a different name, location or status, or clear the filters."
        icon={Search}
        title="No partners found"
      />
    );
  }

  return (
    <div className="workspace-review-list">
      {partners.map((partner) => (
        <details className="workspace-disclosure" key={partner.id}>
          <summary>
            <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 [overflow-wrap:anywhere] sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto]">
              <span className="col-span-2 min-w-0 sm:col-span-1">
                <strong>{partner.name}</strong>
                {(partner.contactEmail || partner.location || partner.type) && (
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {[partner.contactEmail, partner.location, partner.type]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
              </span>
              <span className="min-w-0 text-sm text-muted-foreground">
                {partner.nextFollowUpAt && (
                  <span className="mb-1 block text-sm text-foreground">
                    Follow up {formatDate(partner.nextFollowUpAt)}
                  </span>
                )}
                {formatCount(partner._count.opportunities, "listing")}
                {partner._count.outreachContacts > 0 &&
                  " · " +
                    formatCount(partner._count.outreachContacts, "contact")}
                {partner._count.outreachTasks > 0 &&
                  " · " + formatCount(partner._count.outreachTasks, "task")}
              </span>
              <PartnerStatusBadge status={partner.status} />
            </span>
          </summary>
          <div className="flex flex-wrap gap-2">
            <Link
              className="workspace-secondary"
              prefetch={false}
              href={{
                pathname: "/dashboard/staff/contacts",
                query: { organizationId: partner.id },
              }}
            >
              Contacts ({partner._count.outreachContacts})
            </Link>
            <Link
              className="workspace-secondary"
              prefetch={false}
              href={{
                pathname: "/dashboard/staff/outreach",
                query: { organizationId: partner.id },
              }}
            >
              Outreach tasks ({partner._count.outreachTasks})
            </Link>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <CalendarDays
                  aria-hidden="true"
                  className="h-4 w-4 text-primary"
                />
                Follow-up timing
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {partner.lastContactedAt
                  ? "Last contacted " + formatDate(partner.lastContactedAt)
                  : "No contact date recorded"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {partner.nextFollowUpAt
                  ? "Follow up " + formatDate(partner.nextFollowUpAt)
                  : "No follow-up scheduled"}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Building2
                  aria-hidden="true"
                  className="h-4 w-4 text-primary"
                />
                Notes
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {partner.description || "No partner notes yet."}
              </p>
            </div>
          </div>

          <form
            action={updatePartnerOutreach}
            className="workspace-filters mt-5"
          >
            <input name="organizationId" type="hidden" value={partner.id} />
            <input name="redirectTo" type="hidden" value={redirectTo} />
            <label className="text-sm font-medium text-foreground">
              Status
              <select
                className="workspace-field mt-2"
                defaultValue={partner.status}
                name="status"
              >
                {partnerStatusOptions.map((status) => (
                  <option key={status} value={status}>
                    {formatEnumLabel(status)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-foreground">
              Last contacted
              <input
                className="workspace-field mt-2"
                defaultValue={formatDateInput(partner.lastContactedAt)}
                name="lastContactedAt"
                type="date"
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Next follow-up
              <input
                className="workspace-field mt-2"
                defaultValue={formatDateInput(partner.nextFollowUpAt)}
                name="nextFollowUpAt"
                type="date"
              />
            </label>
            <label className="col-span-full text-sm font-medium text-foreground">
              Partner notes
              <textarea
                className="workspace-field mt-2"
                defaultValue={partner.description ?? ""}
                name="description"
                rows={2}
              />
            </label>
            <SubmitAction
              className="workspace-action justify-self-start"
              pendingLabel="Saving…"
            >
              Save changes
            </SubmitAction>
          </form>
        </details>
      ))}
    </div>
  );
}
