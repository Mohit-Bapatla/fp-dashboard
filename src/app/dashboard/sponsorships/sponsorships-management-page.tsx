import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { SponsorshipAmountField } from "@/app/dashboard/sponsorships/amount-field";
import Link from "next/link";
import type { ReactNode } from "react";

import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { prisma } from "@/lib/db/prisma";
import {
  formatCents,
  formatSponsorLabel,
  sponsorDeliverableStatuses,
  sponsorDeliverableTypes,
  sponsorshipCampaignStatuses,
  sponsorshipCommitmentStatuses,
} from "@/lib/sponsorships/sponsorships";

import {
  saveSponsorDeliverable,
  saveSponsorshipCampaign,
  saveSponsorshipCommitment,
} from "../staff/sponsorships/actions";

type SponsorshipsManagementPageProps = {
  activeHref: string;
  title: string;
};

export async function SponsorshipsManagementPage({
  activeHref,
  title,
}: SponsorshipsManagementPageProps) {
  const [sponsors, campaigns, commitments] = await Promise.all([
    prisma.sponsorOrganization.findMany({
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        status: true,
      },
    }),
    prisma.sponsorshipCampaign.findMany({
      orderBy: {
        updatedAt: "desc",
      },
      include: {
        commitments: true,
      },
    }),
    prisma.sponsorshipCommitment.findMany({
      orderBy: {
        updatedAt: "desc",
      },
      include: {
        campaign: true,
        deliverables: {
          orderBy: {
            dueAt: "asc",
          },
        },
        sponsorOrganization: true,
      },
    }),
  ]);
  const totalCommittedCents = commitments
    .filter((commitment) =>
      ["COMMITTED", "RECEIVED"].includes(commitment.status),
    )
    .reduce((total, commitment) => total + (commitment.amountCents ?? 0), 0);
  const openDeliverables = commitments.reduce(
    (total, commitment) =>
      total +
      commitment.deliverables.filter((deliverable) =>
        ["TODO", "IN_PROGRESS"].includes(deliverable.status),
      ).length,
    0,
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Funding operations"
        title={title}
        description="Track campaigns, commitments and deliverables in US dollars. Recording a commitment does not collect payment."
      />

      <StatGroup>
        <StatCard
          helper="Campaign records for sponsorship outreach."
          label="Campaigns"
          value={campaigns.length.toString()}
        />
        <StatCard
          helper="Total committed and received in USD."
          label="Committed funding"
          value={formatCents(totalCommittedCents)}
        />
        <StatCard
          helper="Deliverables still in todo or in-progress status."
          label="Open deliverables"
          value={openDeliverables.toString()}
        />
      </StatGroup>

      <section className="grid items-start gap-4 xl:grid-cols-2">
        <details
          className="workspace-panel workspace-disclosure"
          open={campaigns.length === 0}
        >
          <summary>
            <span className="workspace-title">Add campaign</span>
          </summary>
          <p className="text-sm text-muted-foreground">
            Group commitments toward an event, annual fund or other goal.
          </p>
          <CampaignForm redirectTo={activeHref} />
        </details>

        <details className="workspace-panel workspace-disclosure">
          <summary>
            <span className="workspace-title">Add commitment</span>
          </summary>
          {sponsors.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              <Link
                href="/dashboard/staff/sponsors"
                className="font-semibold text-primary underline underline-offset-4"
                prefetch={false}
              >
                Add a sponsor
              </Link>{" "}
              before recording a commitment.
            </p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Enter the amount in US dollars, for example 1250.50.
              </p>
              <CommitmentForm
                campaigns={campaigns}
                redirectTo={activeHref}
                sponsors={sponsors}
              />
            </>
          )}
        </details>
      </section>

      <section className="workspace-panel">
        <h2 className="workspace-title">Campaigns</h2>
        {campaigns.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Campaigns will appear here after staff creates them.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-border">
            {campaigns.map((campaign) => (
              <div className="py-4" key={campaign.id}>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {campaign.name}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatSponsorLabel(campaign.status)} | Goal{" "}
                      {formatCents(campaign.goalAmountCents)}
                    </p>
                  </div>
                  <details className="workspace-disclosure min-w-0">
                    <summary>
                      Edit campaign
                      <span className="sr-only"> {campaign.name}</span>
                    </summary>
                    <CampaignForm
                      campaign={{
                        description: campaign.description,
                        endAt: campaign.endAt,
                        goalAmountCents: campaign.goalAmountCents,
                        id: campaign.id,
                        name: campaign.name,
                        startAt: campaign.startAt,
                        status: campaign.status,
                      }}
                      redirectTo={activeHref}
                    />
                  </details>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        {commitments.length === 0 ? (
          <article className="rounded-lg border border-border bg-background p-6 text-sm text-muted-foreground shadow-sm">
            Sponsorship commitments will appear here after staff creates them.
          </article>
        ) : (
          commitments.map((commitment) => (
            <article className="workspace-panel" key={commitment.id}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-sm font-medium text-primary">
                    {formatSponsorLabel(commitment.status)}
                  </p>
                  <h2 className="mt-2 workspace-title">
                    {commitment.sponsorOrganization.name}
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {commitment.campaign?.name ?? "No campaign"} |{" "}
                    {formatCents(commitment.amountCents)}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {commitment.notes || "No notes yet."}
                  </p>
                </div>
              </div>

              <details className="workspace-disclosure mt-5 border-y border-border py-1">
                <summary>
                  Edit commitment
                  <span className="sr-only">
                    {" "}
                    for {commitment.sponsorOrganization.name}
                  </span>
                </summary>
                <CommitmentForm
                  campaigns={campaigns}
                  commitment={{
                    amountCents: commitment.amountCents,
                    campaignId: commitment.campaignId,
                    committedAt: commitment.committedAt,
                    id: commitment.id,
                    notes: commitment.notes,
                    receivedAt: commitment.receivedAt,
                    sponsorOrganizationId: commitment.sponsorOrganizationId,
                    status: commitment.status,
                  }}
                  redirectTo={activeHref}
                  sponsors={sponsors}
                />
              </details>

              <section className="mt-5">
                <h3 className="text-sm font-semibold text-foreground">
                  Deliverables ({commitment.deliverables.length})
                </h3>
                <details className="workspace-disclosure mt-2 border-y border-border py-1">
                  <summary>
                    Add deliverable
                    <span className="sr-only">
                      {" "}
                      for {commitment.sponsorOrganization.name}
                    </span>
                  </summary>
                  <DeliverableForm
                    commitmentId={commitment.id}
                    redirectTo={activeHref}
                  />
                </details>
                <div className="mt-4 divide-y divide-border">
                  {commitment.deliverables.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No deliverables yet.
                    </p>
                  ) : (
                    commitment.deliverables.map((deliverable) => (
                      <div className="py-3" key={deliverable.id}>
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {formatSponsorLabel(deliverable.type)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {formatSponsorLabel(deliverable.status)} | Due{" "}
                              {formatDate(deliverable.dueAt)}
                            </p>
                          </div>
                          <details className="workspace-disclosure min-w-0">
                            <summary>
                              Edit deliverable
                              <span className="sr-only">
                                {" "}
                                {formatSponsorLabel(deliverable.type)} for{" "}
                                {commitment.sponsorOrganization.name}
                              </span>
                            </summary>
                            <DeliverableForm
                              commitmentId={commitment.id}
                              deliverable={{
                                dueAt: deliverable.dueAt,
                                id: deliverable.id,
                                notes: deliverable.notes,
                                status: deliverable.status,
                                type: deliverable.type,
                              }}
                              redirectTo={activeHref}
                            />
                          </details>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </article>
          ))
        )}
      </section>
    </div>
  );
}

function CampaignForm({
  campaign,
  redirectTo,
}: {
  campaign?: {
    description: string | null;
    endAt: Date | null;
    goalAmountCents: number | null;
    id: string;
    name: string;
    startAt: Date | null;
    status: string;
  };
  redirectTo: string;
}) {
  return (
    <form
      action={saveSponsorshipCampaign}
      className="mt-6 grid gap-4 lg:grid-cols-2"
    >
      <input name="campaignId" type="hidden" value={campaign?.id ?? ""} />
      <input name="redirectTo" type="hidden" value={redirectTo} />
      <Field label="Name">
        <input
          className="workspace-field"
          defaultValue={campaign?.name ?? ""}
          name="name"
          required
        />
      </Field>
      <Field label="Status">
        <select
          className="workspace-field"
          defaultValue={campaign?.status ?? "DRAFT"}
          name="status"
        >
          {sponsorshipCampaignStatuses.map((status) => (
            <option key={status} value={status}>
              {formatSponsorLabel(status)}
            </option>
          ))}
        </select>
      </Field>
      <SponsorshipAmountField
        name="goalAmount"
        cents={campaign?.goalAmountCents}
      />
      <Field label="Start">
        <input
          className="workspace-field"
          defaultValue={formatInputDate(campaign?.startAt)}
          name="startAt"
          type="date"
        />
      </Field>
      <Field label="End">
        <input
          className="workspace-field"
          defaultValue={formatInputDate(campaign?.endAt)}
          name="endAt"
          type="date"
        />
      </Field>
      <div className="lg:col-span-2">
        <Field label="Description">
          <textarea
            className="workspace-field min-h-24"
            defaultValue={campaign?.description ?? ""}
            name="description"
          />
        </Field>
      </div>
      <div className="lg:col-span-2">
        <button className="workspace-action" type="submit">
          {campaign ? "Save campaign" : "Create campaign"}
        </button>
      </div>
    </form>
  );
}

function CommitmentForm({
  campaigns,
  commitment,
  redirectTo,
  sponsors,
}: {
  campaigns: Array<{ id: string; name: string }>;
  commitment?: {
    amountCents: number | null;
    campaignId: string | null;
    committedAt: Date | null;
    id: string;
    notes: string | null;
    receivedAt: Date | null;
    sponsorOrganizationId: string;
    status: string;
  };
  redirectTo: string;
  sponsors: Array<{ id: string; name: string }>;
}) {
  return (
    <form
      action={saveSponsorshipCommitment}
      className="mt-6 grid gap-4 lg:grid-cols-2"
    >
      <input name="commitmentId" type="hidden" value={commitment?.id ?? ""} />
      <input name="redirectTo" type="hidden" value={redirectTo} />
      <Field label="Sponsor">
        <select
          className="workspace-field"
          defaultValue={commitment?.sponsorOrganizationId ?? ""}
          name="sponsorOrganizationId"
          required
        >
          <option value="">Choose sponsor</option>
          {sponsors.map((sponsor) => (
            <option key={sponsor.id} value={sponsor.id}>
              {sponsor.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Campaign">
        <select
          className="workspace-field"
          defaultValue={commitment?.campaignId ?? ""}
          name="campaignId"
        >
          <option value="">No campaign</option>
          {campaigns.map((campaign) => (
            <option key={campaign.id} value={campaign.id}>
              {campaign.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Status">
        <select
          className="workspace-field"
          defaultValue={commitment?.status ?? "PLEDGED"}
          name="status"
        >
          {sponsorshipCommitmentStatuses.map((status) => (
            <option key={status} value={status}>
              {formatSponsorLabel(status)}
            </option>
          ))}
        </select>
      </Field>
      <SponsorshipAmountField name="amount" cents={commitment?.amountCents} />
      <Field label="Committed at">
        <input
          className="workspace-field"
          defaultValue={formatInputDate(commitment?.committedAt)}
          name="committedAt"
          type="date"
        />
      </Field>
      <Field label="Received at">
        <input
          className="workspace-field"
          defaultValue={formatInputDate(commitment?.receivedAt)}
          name="receivedAt"
          type="date"
        />
      </Field>
      <div className="lg:col-span-2">
        <Field label="Notes">
          <textarea
            className="workspace-field min-h-24"
            defaultValue={commitment?.notes ?? ""}
            name="notes"
          />
        </Field>
      </div>
      <div className="lg:col-span-2">
        <button className="workspace-action" type="submit">
          {commitment ? "Save commitment" : "Create commitment"}
        </button>
      </div>
    </form>
  );
}

function DeliverableForm({
  commitmentId,
  deliverable,
  redirectTo,
}: {
  commitmentId: string;
  deliverable?: {
    dueAt: Date | null;
    id: string;
    notes: string | null;
    status: string;
    type: string;
  };
  redirectTo: string;
}) {
  return (
    <form
      action={saveSponsorDeliverable}
      className="mt-4 grid gap-3 lg:grid-cols-2"
    >
      <input name="deliverableId" type="hidden" value={deliverable?.id ?? ""} />
      <input name="commitmentId" type="hidden" value={commitmentId} />
      <input name="redirectTo" type="hidden" value={redirectTo} />
      <Field label="Type">
        <select
          className="workspace-field"
          defaultValue={deliverable?.type ?? "LOGO_PLACEMENT"}
          name="type"
        >
          {sponsorDeliverableTypes.map((type) => (
            <option key={type} value={type}>
              {formatSponsorLabel(type)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Status">
        <select
          className="workspace-field"
          defaultValue={deliverable?.status ?? "TODO"}
          name="status"
        >
          {sponsorDeliverableStatuses.map((status) => (
            <option key={status} value={status}>
              {formatSponsorLabel(status)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Due at">
        <input
          className="workspace-field"
          defaultValue={formatInputDate(deliverable?.dueAt)}
          name="dueAt"
          type="date"
        />
      </Field>
      <div className="lg:col-span-2">
        <Field label="Notes">
          <textarea
            className="workspace-field min-h-20"
            defaultValue={deliverable?.notes ?? ""}
            name="notes"
          />
        </Field>
      </div>
      <div className="lg:col-span-2">
        <button className="workspace-secondary" type="submit">
          {deliverable ? "Save deliverable" : "Add deliverable"}
        </button>
      </div>
    </form>
  );
}

function Field({ children, label }: { children: ReactNode; label: string }) {
  return (
    <label className="block text-sm font-medium text-foreground">
      {label}
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

function formatDate(value: Date | null) {
  if (!value) {
    return "not set";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

function formatInputDate(value?: Date | null) {
  if (!value) {
    return "";
  }

  return value.toISOString().slice(0, 10);
}
