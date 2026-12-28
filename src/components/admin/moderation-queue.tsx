import { listingStatusTone } from "@/components/dashboard/listing-table";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import type { ReactNode } from "react";
import {
  archiveModeratedOpportunity,
  clearOpportunityFlags,
  flagOpportunity,
  publishModeratedOpportunity,
  rejectModeratedOpportunity,
  updatePartnerVerification,
} from "@/app/dashboard/admin/moderation/actions";
import type {
  OpportunityStatus,
  PartnerVerificationStatus,
} from "@/generated/prisma/enums";

export type ModerationPartnerItem = {
  contactEmail: string | null;
  id: string;
  name: string;
  verificationChecklist: string[];
  verificationNotes: string | null;
  verificationStatus: PartnerVerificationStatus;
};

export type ModerationOpportunityItem = {
  checks: string[];
  deadline: Date | null;
  id: string;
  moderationFlags: string[];
  moderationNotes: string | null;
  organization: {
    name: string;
    verificationStatus: PartnerVerificationStatus;
  };
  status: OpportunityStatus;
  title: string;
};

type ModerationQueueProps = {
  listingNavigation: ReactNode;
  partnerNavigation: ReactNode;
  filtered: boolean;
  opportunities: ModerationOpportunityItem[];
  partners: ModerationPartnerItem[];
  redirectTo: string;
};

const verificationTone: Record<PartnerVerificationStatus, string> = {
  UNVERIFIED: "workspace-neutral",
  IN_REVIEW: "workspace-flag",
  SUSPENDED: "workspace-caution",
  VERIFIED: "workspace-positive",
};

const verificationStatuses: PartnerVerificationStatus[] = [
  "UNVERIFIED",
  "IN_REVIEW",
  "VERIFIED",
  "SUSPENDED",
];

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatDate(value: Date | null) {
  if (!value) {
    return "Not set";
  }

  return formatOfficialDeadline(value);
}

export function ModerationQueue({
  listingNavigation,
  partnerNavigation,
  filtered,
  opportunities,
  partners,
  redirectTo,
}: ModerationQueueProps) {
  return (
    <div className="grid gap-8">
      <section className="pt-1" id="partners">
        <h2 className="workspace-title">Partner verification</h2>
        <div className="workspace-review-list mt-4">
          {partners.length > 0 ? (
            partners.map((partner) => (
              <details className="workspace-disclosure" key={partner.id}>
                <summary>
                  <span className="flex-1 basis-56">
                    <strong className="block text-sm font-semibold text-foreground">
                      {partner.name}
                    </strong>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {partner.contactEmail ?? "No contact email"}
                    </span>
                  </span>
                  <span
                    className={`workspace-badge ${verificationTone[partner.verificationStatus]}`}
                  >
                    {formatEnumLabel(partner.verificationStatus)}
                  </span>
                </summary>
                <form
                  action={updatePartnerVerification}
                  className="workspace-filters mt-4"
                >
                  <input
                    name="organizationId"
                    type="hidden"
                    value={partner.id}
                  />
                  <input name="redirectTo" type="hidden" value={redirectTo} />
                  <label className="text-sm font-medium text-foreground">
                    Verification
                    <select
                      className="workspace-field mt-2"
                      defaultValue={partner.verificationStatus}
                      name="verificationStatus"
                    >
                      {verificationStatuses.map((status) => (
                        <option key={status} value={status}>
                          {formatEnumLabel(status)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-medium text-foreground">
                    Checklist
                    <textarea
                      className="workspace-field mt-2 min-h-20"
                      defaultValue={partner.verificationChecklist.join("\n")}
                      name="verificationChecklist"
                      placeholder="One checklist item per line"
                    />
                  </label>
                  <label className="text-sm font-medium text-foreground">
                    Notes
                    <textarea
                      className="workspace-field mt-2 min-h-20"
                      defaultValue={partner.verificationNotes ?? ""}
                      name="verificationNotes"
                    />
                  </label>
                  <SubmitAction
                    pendingLabel="Saving…"
                    review={{
                      heading: "Save verification changes?",
                      subject: partner.name,
                      selection: "verificationStatus",
                      confirm: "Save verification",
                    }}
                  >
                    Save
                  </SubmitAction>
                </form>
              </details>
            ))
          ) : (
            <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
              {filtered
                ? "No unverified partners match your search."
                : "No unverified partner records need review."}
            </p>
          )}
        </div>
        {partnerNavigation}
      </section>

      <section className="pt-1" id="listings">
        <h2 className="workspace-title">Opportunity moderation</h2>
        <div className="workspace-review-list mt-4">
          {opportunities.length > 0 ? (
            opportunities.map((opportunity) => (
              <details className="workspace-disclosure" key={opportunity.id}>
                <summary>
                  <span className="flex-1 basis-56">
                    <strong className="block text-sm font-semibold text-foreground">
                      {opportunity.title}
                    </strong>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {opportunity.organization.name} · Deadline{" "}
                      {formatDate(opportunity.deadline)}
                    </span>
                  </span>
                  <span
                    className={`workspace-badge ${listingStatusTone[opportunity.status]}`}
                  >
                    {formatEnumLabel(opportunity.status)}
                  </span>
                  {opportunity.moderationFlags.length +
                    opportunity.checks.length >
                    0 && (
                    <span className="workspace-badge workspace-flag">
                      {[
                        opportunity.checks.length
                          ? `${opportunity.checks.length} ${opportunity.checks.length === 1 ? "check" : "checks"}`
                          : null,
                        opportunity.moderationFlags.length
                          ? `${opportunity.moderationFlags.length} ${opportunity.moderationFlags.length === 1 ? "flag" : "flags"}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  )}
                </summary>

                <div className="mt-4 flex flex-wrap gap-2">
                  {[...opportunity.checks, ...opportunity.moderationFlags].map(
                    (flag) => (
                      <span
                        className="workspace-badge workspace-flag"
                        key={flag}
                      >
                        {flag}
                      </span>
                    ),
                  )}
                  {opportunity.checks.length === 0 &&
                  opportunity.moderationFlags.length === 0 ? (
                    <span className="text-sm text-muted-foreground">
                      No active checks or flags.
                    </span>
                  ) : null}
                </div>

                {opportunity.moderationNotes ? (
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                    {opportunity.moderationNotes}
                  </p>
                ) : null}

                <div className="mt-4 grid gap-4">
                  <form
                    action={flagOpportunity}
                    className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end"
                  >
                    <input
                      name="opportunityId"
                      type="hidden"
                      value={opportunity.id}
                    />
                    <input name="redirectTo" type="hidden" value={redirectTo} />
                    <label className="text-sm font-medium text-foreground">
                      Flag
                      <input
                        className="workspace-field mt-2"
                        name="flag"
                        placeholder="e.g. Needs clearer instructions"
                        required
                      />
                    </label>
                    <label className="text-sm font-medium text-foreground">
                      Notes
                      <input
                        className="workspace-field mt-2"
                        name="moderationNotes"
                      />
                    </label>
                    <button className="workspace-secondary" type="submit">
                      Flag
                    </button>
                  </form>

                  <div className="flex flex-wrap gap-2">
                    <ModerationButton
                      title={`${opportunity.title} · ${opportunity.organization.name}`}
                      action={publishModeratedOpportunity}
                      label="Publish"
                      opportunityId={opportunity.id}
                      redirectTo={redirectTo}
                    />
                    <ModerationButton
                      title={`${opportunity.title} · ${opportunity.organization.name}`}
                      action={rejectModeratedOpportunity}
                      label="Reject"
                      opportunityId={opportunity.id}
                      redirectTo={redirectTo}
                    />
                    <ModerationButton
                      title={`${opportunity.title} · ${opportunity.organization.name}`}
                      action={archiveModeratedOpportunity}
                      label="Archive"
                      opportunityId={opportunity.id}
                      redirectTo={redirectTo}
                    />
                    <ModerationButton
                      title={`${opportunity.title} · ${opportunity.organization.name}`}
                      action={clearOpportunityFlags}
                      label="Clear flags"
                      opportunityId={opportunity.id}
                      redirectTo={redirectTo}
                    />
                  </div>
                </div>
              </details>
            ))
          ) : (
            <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
              {filtered
                ? "No opportunities in moderation match your search."
                : "No opportunities currently need moderation."}
            </p>
          )}
        </div>
        {listingNavigation}
      </section>
    </div>
  );
}

function ModerationButton({
  title,
  action,
  label,
  opportunityId,
  redirectTo,
}: {
  title: string;
  action: (formData: FormData) => void | Promise<void>;
  label: string;
  opportunityId: string;
  redirectTo: string;
}) {
  return (
    <form action={action}>
      <input name="opportunityId" type="hidden" value={opportunityId} />
      <input name="redirectTo" type="hidden" value={redirectTo} />
      <SubmitAction
        className="workspace-secondary"
        pendingLabel="Updating…"
        review={{
          heading: label + "?",
          subject: title,
          explanation:
            label === "Reject"
              ? "The listing stays out of the directory. Organization members receive the decision and can revise the listing."
              : label === "Archive"
                ? "This removes the listing from the directory. Existing applications stay on file."
                : undefined,
          confirm: label,
          destructive: label !== "Publish",
        }}
      >
        {label}
      </SubmitAction>
    </form>
  );
}
