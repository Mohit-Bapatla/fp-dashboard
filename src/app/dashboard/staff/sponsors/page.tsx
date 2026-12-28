import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { Plus, Users } from "lucide-react";
import type { ReactNode } from "react";

import { SubmitAction } from "@/components/dashboard/submit-action";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { prisma } from "@/lib/db/prisma";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";
import {
  formatSponsorLabel,
  sponsorInteractionTypes,
  sponsorStatuses,
} from "@/lib/sponsorships/sponsorships";

import {
  saveSponsorContact,
  saveSponsorInteraction,
  saveSponsorOrganization,
} from "./actions";

export default async function StaffSponsorsPage() {
  await assertPlacementQueueAccess();

  const sponsors = await prisma.sponsorOrganization.findMany({
    orderBy: {
      updatedAt: "desc",
    },
    include: {
      contacts: {
        orderBy: {
          updatedAt: "desc",
        },
      },
      interactions: {
        orderBy: {
          occurredAt: "desc",
        },
        take: 5,
        include: {
          contact: true,
        },
      },
      _count: {
        select: {
          commitments: true,
        },
      },
    },
  });
  const contactCount = sponsors.reduce(
    (total, sponsor) => total + sponsor.contacts.length,
    0,
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Sponsor CRM"
        title="Sponsors"
        description="Track sponsor organizations, contacts, and outreach history without payment processing or email automation."
      />

      <StatGroup>
        <StatCard
          helper="Sponsor organizations in the funding pipeline."
          label="Sponsors"
          value={sponsors.length.toString()}
        />
        <StatCard
          helper="People tied to sponsor organizations."
          label="Contacts"
          value={contactCount.toString()}
        />
        <StatCard
          helper="Organizations with committed or active status."
          label="Committed or active"
          value={sponsors
            .filter((sponsor) =>
              ["COMMITTED", "ACTIVE"].includes(sponsor.status),
            )
            .length.toString()}
        />
      </StatGroup>

      <details className="workspace-panel workspace-disclosure">
        <summary>
          <Plus aria-hidden="true" size={18} />
          Add sponsor
        </summary>
        <p className="text-sm text-muted-foreground">
          This creates an internal record. It won’t publish a sponsor or contact
          anyone.
        </p>
        <SponsorOrganizationForm redirectTo="/dashboard/staff/sponsors" />
      </details>

      <section className="space-y-4">
        <h2 className="workspace-title">Organizations</h2>
        <p className="text-sm text-muted-foreground">
          Most recently updated first. Open an organization to see contacts and
          the five latest interactions.
        </p>
        {sponsors.length === 0 ? (
          <article className="rounded-lg border border-border bg-background p-6 text-sm text-muted-foreground shadow-sm">
            Sponsor organizations will appear here after staff creates them.
          </article>
        ) : (
          sponsors.map((sponsor) => (
            <details
              className="workspace-panel workspace-disclosure"
              key={sponsor.id}
            >
              <summary>
                <span className="min-w-0 flex-1 basis-52">
                  <strong>{sponsor.name}</strong>
                  <span className="block text-sm text-muted-foreground">
                    {sponsor.contacts.length}{" "}
                    {sponsor.contacts.length === 1 ? "contact" : "contacts"}
                    {sponsor.location && " · " + sponsor.location}
                  </span>
                </span>
                <span className="workspace-badge workspace-info">
                  {formatSponsorLabel(sponsor.status)}
                </span>
              </summary>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 w-full">
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {sponsor.description || "No description yet."}
                  </p>
                  <dl className="mt-4 grid gap-3 text-sm text-muted-foreground md:grid-cols-2">
                    <Fact
                      label="Website"
                      value={sponsor.website || "Not set"}
                    />
                    <Fact
                      label="Contact email"
                      value={sponsor.contactEmail || "Not set"}
                    />
                    <Fact
                      label="Location"
                      value={sponsor.location || "Not set"}
                    />
                    <Fact
                      label="Donation link"
                      value={sponsor.donationUrl || "Not set"}
                    />
                  </dl>
                </div>
              </div>

              <details className="workspace-disclosure mt-6 rounded-lg border border-border p-4">
                <summary className="cursor-pointer text-sm font-semibold text-foreground">
                  Edit sponsor<span className="sr-only"> {sponsor.name}</span>
                </summary>
                <SponsorOrganizationForm
                  redirectTo="/dashboard/staff/sponsors"
                  sponsor={{
                    contactEmail: sponsor.contactEmail,
                    description: sponsor.description,
                    donationUrl: sponsor.donationUrl,
                    id: sponsor.id,
                    location: sponsor.location,
                    name: sponsor.name,
                    status: sponsor.status,
                    website: sponsor.website,
                  }}
                />
              </details>

              <div className="mt-6 grid gap-4 xl:grid-cols-2">
                <section className="rounded-lg border border-border p-4">
                  <div className="flex items-center gap-2">
                    <Users
                      aria-hidden="true"
                      className="h-4 w-4 text-primary"
                    />
                    <h3 className="text-sm font-semibold text-foreground">
                      Contacts
                    </h3>
                  </div>
                  <details className="workspace-disclosure">
                    <summary>
                      Add a contact
                      <span className="sr-only"> for {sponsor.name}</span>
                    </summary>
                    <SponsorContactForm
                      redirectTo="/dashboard/staff/sponsors"
                      sponsorId={sponsor.id}
                    />
                  </details>
                  <div className="mt-4 divide-y divide-border">
                    {sponsor.contacts.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No contacts yet.
                      </p>
                    ) : (
                      sponsor.contacts.map((contact) => (
                        <div className="py-3" key={contact.id}>
                          <p className="text-sm font-medium text-foreground">
                            {[contact.firstName, contact.lastName]
                              .filter(Boolean)
                              .join(" ")}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {contact.title || "No title"} ·{" "}
                            {contact.email || "No email"}
                          </p>
                          <details className="workspace-disclosure mt-3">
                            <summary className="cursor-pointer text-sm font-medium text-primary">
                              Edit contact
                              <span className="sr-only">
                                {" "}
                                {contact.firstName} {contact.lastName}
                              </span>
                            </summary>
                            <SponsorContactForm
                              contact={{
                                email: contact.email,
                                firstName: contact.firstName,
                                id: contact.id,
                                lastName: contact.lastName,
                                title: contact.title,
                              }}
                              redirectTo="/dashboard/staff/sponsors"
                              sponsorId={sponsor.id}
                            />
                          </details>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="rounded-lg border border-border p-4">
                  <h3 className="text-sm font-semibold text-foreground">
                    Contact history
                  </h3>
                  <details className="workspace-disclosure">
                    <summary>
                      Log an interaction
                      <span className="sr-only"> for {sponsor.name}</span>
                    </summary>
                    <SponsorInteractionForm
                      contacts={sponsor.contacts}
                      redirectTo="/dashboard/staff/sponsors"
                      sponsorId={sponsor.id}
                    />
                  </details>
                  <div className="mt-4 divide-y divide-border">
                    {sponsor.interactions.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No interactions yet.
                      </p>
                    ) : (
                      sponsor.interactions.map((interaction) => (
                        <div className="py-3" key={interaction.id}>
                          <p className="text-sm font-medium text-foreground">
                            {formatSponsorLabel(interaction.type)} ·{" "}
                            <time
                              dateTime={interaction.occurredAt.toISOString()}
                            >
                              {interaction.occurredAt.toLocaleDateString(
                                "en-US",
                                { dateStyle: "medium", timeZone: "UTC" },
                              )}{" "}
                              UTC
                            </time>
                          </p>
                          <p className="text-sm leading-6 text-muted-foreground">
                            {interaction.body}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </details>
          ))
        )}
      </section>
    </div>
  );
}

function SponsorOrganizationForm({
  redirectTo,
  sponsor,
}: {
  redirectTo: string;
  sponsor?: {
    contactEmail: string | null;
    description: string | null;
    donationUrl: string | null;
    id: string;
    location: string | null;
    name: string;
    status: string;
    website: string | null;
  };
}) {
  return (
    <form
      action={saveSponsorOrganization}
      className="mt-6 grid gap-4 lg:grid-cols-2"
    >
      <input name="sponsorId" type="hidden" value={sponsor?.id ?? ""} />
      <input name="redirectTo" type="hidden" value={redirectTo} />
      <Field label="Organization name (required)">
        <input
          className="workspace-field"
          defaultValue={sponsor?.name ?? ""}
          name="name"
          required
        />
      </Field>
      <Field label="Status">
        <select
          className="workspace-field"
          defaultValue={sponsor?.status ?? "PROSPECT"}
          name="status"
        >
          {sponsorStatuses.map((status) => (
            <option key={status} value={status}>
              {formatSponsorLabel(status)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Website">
        <input
          className="workspace-field"
          defaultValue={sponsor?.website ?? ""}
          name="website"
          type="url"
        />
      </Field>
      <Field label="Contact email">
        <input
          className="workspace-field"
          defaultValue={sponsor?.contactEmail ?? ""}
          name="contactEmail"
          type="email"
        />
      </Field>
      <Field label="Location">
        <input
          className="workspace-field"
          defaultValue={sponsor?.location ?? ""}
          name="location"
        />
      </Field>
      <Field label="Donation link">
        <input
          className="workspace-field"
          defaultValue={sponsor?.donationUrl ?? ""}
          name="donationUrl"
          type="url"
        />
      </Field>
      <div className="lg:col-span-2">
        <Field label="Description">
          <textarea
            className="workspace-field min-h-24"
            defaultValue={sponsor?.description ?? ""}
            name="description"
          />
        </Field>
      </div>
      <div className="lg:col-span-2">
        <SubmitAction pendingLabel="Saving sponsor…">
          {sponsor ? "Save sponsor" : "Create sponsor"}
        </SubmitAction>
      </div>
    </form>
  );
}

function SponsorContactForm({
  contact,
  redirectTo,
  sponsorId,
}: {
  contact?: {
    email: string | null;
    firstName: string;
    id: string;
    lastName: string | null;
    title: string | null;
  };
  redirectTo: string;
  sponsorId: string;
}) {
  return (
    <form action={saveSponsorContact} className="mt-4 grid gap-3">
      <input name="contactId" type="hidden" value={contact?.id ?? ""} />
      <input name="sponsorOrganizationId" type="hidden" value={sponsorId} />
      <input name="redirectTo" type="hidden" value={redirectTo} />
      <Field label="First name (required)">
        {" "}
        <input
          className="workspace-field"
          defaultValue={contact?.firstName ?? ""}
          name="firstName"
          required
        />
      </Field>
      <Field label="Last name">
        {" "}
        <input
          className="workspace-field"
          defaultValue={contact?.lastName ?? ""}
          name="lastName"
        />
      </Field>
      <Field label="Email">
        {" "}
        <input
          className="workspace-field"
          defaultValue={contact?.email ?? ""}
          name="email"
          type="email"
        />
      </Field>
      <Field label="Title">
        {" "}
        <input
          className="workspace-field"
          defaultValue={contact?.title ?? ""}
          name="title"
        />
      </Field>
      <SubmitAction
        className="workspace-secondary"
        pendingLabel="Saving contact…"
      >
        {contact ? "Save contact" : "Add contact"}
      </SubmitAction>
    </form>
  );
}

function SponsorInteractionForm({
  contacts,
  redirectTo,
  sponsorId,
}: {
  contacts: Array<{ firstName: string; id: string; lastName: string | null }>;
  redirectTo: string;
  sponsorId: string;
}) {
  return (
    <form action={saveSponsorInteraction} className="mt-4 grid gap-3">
      <input name="sponsorOrganizationId" type="hidden" value={sponsorId} />
      <input name="redirectTo" type="hidden" value={redirectTo} />
      <Field label="Interaction type">
        <select className="workspace-field" name="type">
          {sponsorInteractionTypes.map((type) => (
            <option key={type} value={type}>
              {formatSponsorLabel(type)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Contact">
        <select className="workspace-field" name="contactId">
          <option value="">No specific contact</option>
          {contacts.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {[contact.firstName, contact.lastName].filter(Boolean).join(" ")}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Interaction notes (required)">
        <textarea className="workspace-field min-h-24" name="body" required />
      </Field>
      <SubmitAction
        className="workspace-secondary"
        pendingLabel="Saving interaction…"
      >
        Add interaction
      </SubmitAction>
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

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-medium text-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
