import { Building2, CalendarDays, Search } from "lucide-react";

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

function formatDate(value: Date | null) {
  if (!value) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

export function StaffPartnerCrmList({
  partners,
  redirectTo,
}: StaffPartnerCrmListProps) {
  if (partners.length === 0) {
    return (
      <EmptyState
        description="No partner organizations match the current filters. Clear filters or create partners from the admin opportunity workflow."
        icon={Search}
        title="No partners found"
      />
    );
  }

  return (
    <div className="grid gap-3">
      {partners.map((partner) => (
        <details
          className="workspace-panel workspace-disclosure"
          key={partner.id}
        >
          <summary>
            <span className="min-w-0 flex-1 basis-56">
              <strong>{partner.name}</strong>
              <span className="mt-1 block text-xs text-muted-foreground">
                {partner.contactEmail || "No contact email"} ·{" "}
                {partner.location || "No location"} ·{" "}
                {partner.type || "No type"}
              </span>
            </span>
            <span className="min-w-0 flex-1 basis-48 text-sm">
              Next follow-up {formatDate(partner.nextFollowUpAt)}
              <span className="mt-1 block text-xs text-muted-foreground">
                {partner._count.outreachContacts} contacts ·{" "}
                {partner._count.outreachTasks} tasks ·{" "}
                {partner._count.opportunities} listings
              </span>
            </span>
            <PartnerStatusBadge status={partner.status} />
          </summary>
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
                Last contacted {formatDate(partner.lastContactedAt)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Next follow-up {formatDate(partner.nextFollowUpAt)}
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
            <label className="text-sm font-medium text-foreground">
              Partner notes
              <input
                className="workspace-field mt-2"
                defaultValue={partner.description ?? ""}
                name="description"
                placeholder="Internal partner notes"
              />
            </label>
            <button className="workspace-action" type="submit">
              Save
            </button>
          </form>
        </details>
      ))}
    </div>
  );
}
