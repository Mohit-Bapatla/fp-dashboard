import { SubmitAction } from "@/components/dashboard/submit-action";
import { Search } from "lucide-react";

import { saveOutreachContact } from "@/app/dashboard/staff/crm-actions";
import { EmptyState } from "@/components/dashboard/empty-state";
import { formatDateInput } from "@/lib/staff/crm-validation";

export type StaffContactCrmItem = {
  id: string;
  email: string | null;
  firstName: string;
  lastContactedAt: Date | null;
  lastName: string | null;
  nextFollowUpAt: Date | null;
  notes: string | null;
  organizationId: string;
  organization: {
    name: string;
  };
  phone: string | null;
  title: string | null;
};

export type StaffOrganizationOption = {
  id: string;
  name: string;
};

type StaffContactCrmListProps = {
  contacts: StaffContactCrmItem[];
  organizations: StaffOrganizationOption[];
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

function ContactForm({
  contact,
  organizations,
  redirectTo,
}: {
  contact?: StaffContactCrmItem;
  organizations: StaffOrganizationOption[];
  redirectTo: string;
}) {
  return (
    <form
      action={saveOutreachContact}
      className="grid gap-4 rounded-lg border border-border bg-background p-4 lg:grid-cols-3"
    >
      <input name="redirectTo" type="hidden" value={redirectTo} />
      {contact ? (
        <input name="contactId" type="hidden" value={contact.id} />
      ) : null}
      <label className="text-sm font-medium text-foreground">
        Organization
        <select
          className="workspace-field mt-2"
          defaultValue={contact?.organizationId ?? ""}
          name="organizationId"
          required
        >
          <option value="">Choose organization</option>
          {organizations.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-foreground">
        First name
        <input
          className="workspace-field mt-2"
          defaultValue={contact?.firstName ?? ""}
          name="firstName"
          required
        />
      </label>
      <label className="text-sm font-medium text-foreground">
        Last name
        <input
          className="workspace-field mt-2"
          defaultValue={contact?.lastName ?? ""}
          name="lastName"
        />
      </label>
      <label className="text-sm font-medium text-foreground">
        Email
        <input
          className="workspace-field mt-2"
          defaultValue={contact?.email ?? ""}
          name="email"
          type="email"
        />
      </label>
      <label className="text-sm font-medium text-foreground">
        Phone
        <input
          className="workspace-field mt-2"
          defaultValue={contact?.phone ?? ""}
          name="phone"
        />
      </label>
      <label className="text-sm font-medium text-foreground">
        Title
        <input
          className="workspace-field mt-2"
          defaultValue={contact?.title ?? ""}
          name="title"
        />
      </label>
      <label className="text-sm font-medium text-foreground">
        Last contacted
        <input
          className="workspace-field mt-2"
          defaultValue={formatDateInput(contact?.lastContactedAt)}
          name="lastContactedAt"
          type="date"
        />
      </label>
      <label className="text-sm font-medium text-foreground">
        Next follow-up
        <input
          className="workspace-field mt-2"
          defaultValue={formatDateInput(contact?.nextFollowUpAt)}
          name="nextFollowUpAt"
          type="date"
        />
      </label>
      <label className="text-sm font-medium text-foreground lg:col-span-3">
        Notes
        <textarea
          className="workspace-field mt-2 min-h-24"
          defaultValue={contact?.notes ?? ""}
          name="notes"
        />
      </label>
      <div className="lg:col-span-3">
        <SubmitAction pendingLabel="Saving…">
          {contact ? "Save contact" : "Create contact"}
        </SubmitAction>
      </div>
    </form>
  );
}

export function NewContactForm({
  organizations,
  redirectTo,
}: {
  organizations: StaffOrganizationOption[];
  redirectTo: string;
}) {
  return (
    <details className="workspace-disclosure workspace-panel">
      <summary>
        <span className="workspace-title">Create outreach contact</span>
      </summary>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Add a person connected to a partner organization for outreach tracking.
      </p>
      <div className="mt-5">
        <ContactForm organizations={organizations} redirectTo={redirectTo} />
      </div>
    </details>
  );
}

export function StaffContactCrmList({
  contacts,
  organizations,
  redirectTo,
}: StaffContactCrmListProps) {
  if (contacts.length === 0) {
    return (
      <EmptyState
        description="No outreach contacts match the current filters. Add a new contact or clear filters."
        icon={Search}
        title="No contacts found"
      />
    );
  }

  return (
    <div className="workspace-review-list">
      {contacts.map((contact) => (
        <details className="workspace-disclosure" key={contact.id}>
          <summary>
            <span className="min-w-0 flex-1 basis-48">
              <strong>
                {[contact.firstName, contact.lastName]
                  .filter(Boolean)
                  .join(" ")}
              </strong>
              <span className="mt-1 block text-sm text-muted-foreground">
                {contact.organization.name} · {contact.title || "No title"}
              </span>
            </span>
            <span className="min-w-0 flex-1 basis-44 text-sm">
              {contact.email || "No email"}
              <span className="mt-1 block text-sm text-muted-foreground">
                {contact.phone || "No phone"}
              </span>
            </span>
            <span className="min-w-0 flex-1 basis-40 text-sm">
              {contact.nextFollowUpAt
                ? "Next follow-up " + formatDate(contact.nextFollowUpAt)
                : "No follow-up scheduled"}
              <span className="mt-1 block text-sm text-muted-foreground">
                {contact.lastContactedAt
                  ? "Last contacted " + formatDate(contact.lastContactedAt)
                  : "No contact date recorded"}
              </span>
            </span>
          </summary>
          <div className="mt-5 rounded-lg border border-border bg-muted/20 p-4">
            <p className="text-sm font-medium text-foreground">Notes</p>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
              {contact.notes || "No contact notes yet."}
            </p>
          </div>

          <section>
            <h2 className="workspace-title mt-4">Edit contact</h2>
            <div className="mt-4">
              <ContactForm
                contact={contact}
                organizations={organizations}
                redirectTo={redirectTo}
              />
            </div>
          </section>
        </details>
      ))}
    </div>
  );
}
