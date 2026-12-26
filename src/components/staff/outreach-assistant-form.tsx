"use client";

import { Copy, Wand2 } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { useRetainedForm } from "@/components/dashboard/use-retained-form";

import {
  generateOutreachDraft,
  type OutreachAssistantState,
} from "@/app/dashboard/staff/outreach/assistant/actions";
import {
  formatOutreachTemplateType,
  outreachTemplateTypes,
} from "@/lib/staff/outreach-assistant-options";

type Option = {
  id: string;
  label: string;
};

type OutreachAssistantFormProps = {
  contacts: Array<Option & { organizationId: string }>;
  organizations: Option[];
  placementRequests: Option[];
};

const initialState: OutreachAssistantState = {
  body: "",
  error: null,
  subject: "",
};

export function OutreachAssistantForm({
  contacts,
  organizations,
  placementRequests,
}: OutreachAssistantFormProps) {
  const [state, formAction, pending] = useActionState(
    generateOutreachDraft,
    initialState,
  );
  const form = useRetainedForm();
  const [host, setHost] = useState("");
  const [person, setPerson] = useState("");
  const [request, setRequest] = useState("");
  const recipient =
    contacts.find((item) => item.id === person)?.label ??
    organizations.find((item) => item.id === host)?.label;
  const placement = placementRequests.find(
    (item) => item.id === request,
  )?.label;
  const choices = contacts.filter(
    (contact) => !host || contact.organizationId === host,
  );
  // Preserve the editable result on rate limits and other action errors.
  const [shown, setShown] = useState({ draft: state, version: 0 });
  if (!state.error && state !== shown.draft) {
    setShown({ draft: state, version: shown.version + 1 });
  }
  const hasDraft = Boolean(shown.draft.subject || shown.draft.body);
  const draftHeading = useRef<HTMLHeadingElement>(null);

  return (
    <section className="workspace-panel">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-primary">
          <Wand2 aria-hidden="true" className="h-5 w-5" />
        </div>
        <div>
          <h2 className="workspace-title">Outreach draft assistant</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            The selected context and notes may be sent to OpenAI. Leave out
            sensitive details. You can edit the draft here before copying it.
          </p>
        </div>
      </div>

      <form ref={form} action={formAction} className="mt-5">
        <fieldset
          disabled={pending}
          className="grid min-w-0 grid-cols-1 items-end gap-4 lg:grid-cols-3"
        >
          <label className="text-sm font-medium text-foreground">
            Template
            <select
              className="workspace-field mt-2"
              name="templateType"
              required
            >
              {outreachTemplateTypes.map((template) => (
                <option key={template} value={template}>
                  {formatOutreachTemplateType(template)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Organization
            <select
              className="workspace-field mt-2"
              name="organizationId"
              value={host}
              onChange={(event) => {
                const selected = event.currentTarget.value;
                setHost(selected);
                if (
                  selected &&
                  !contacts.some(
                    (c) => c.id === person && c.organizationId === selected,
                  )
                )
                  setPerson("");
              }}
            >
              <option value="">No organization</option>
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Contact
            <span className="block text-xs text-muted-foreground">
              {host
                ? "Only contacts at this organization"
                : "All organizations"}
            </span>
            <select
              className="workspace-field mt-2"
              name="contactId"
              value={person}
              onChange={(event) => setPerson(event.currentTarget.value)}
            >
              <option value="">No contact</option>
              {choices.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground lg:col-span-2">
            Placement request
            <select
              className="workspace-field mt-2"
              name="placementRequestId"
              value={request}
              onChange={(event) => setRequest(event.currentTarget.value)}
            >
              <option value="">No placement request</option>
              {placementRequests.map((request) => (
                <option key={request.id} value={request.id}>
                  {request.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Specialty or focus
            <input
              className="workspace-field mt-2"
              name="specialty"
              placeholder="Cardiology, research, shadowing"
            />
          </label>
          <label className="text-sm font-medium text-foreground lg:col-span-3">
            Extra notes
            <textarea
              className="workspace-field mt-2 min-h-24"
              name="extraNotes"
              placeholder="For example, include the proposed workshop dates."
            />
          </label>
        </fieldset>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <SubmitAction
            pendingLabel="Preparing draft…"
            review={{
              heading: hasDraft
                ? "Replace this draft?"
                : "Prepare an outreach draft?",
              subject:
                [recipient, placement].filter(Boolean).join(" · ") ||
                "No linked contact, organization or placement",
              selection: "templateType",
              selectionLabel: "Template",
              explanation: hasDraft
                ? "Copy any edits you want to keep first. This can send the selected context and notes to OpenAI. No email will be sent."
                : "This can send the selected context and notes to OpenAI. Use only information you’re allowed to share. No email will be sent.",
              confirm: hasDraft ? "Replace draft" : "Generate draft",
              dismiss: hasDraft ? "Keep draft" : "Cancel",
            }}
          >
            {hasDraft ? "Review replacement" : "Review draft request"}
          </SubmitAction>
          {hasDraft && (
            <button
              type="button"
              className="workspace-secondary"
              onClick={() => draftHeading.current?.focus()}
            >
              Go to draft
            </button>
          )}
        </div>
      </form>

      {state.error ? (
        <p role="alert" className="mt-4 text-sm text-error">
          {state.error} {hasDraft && "Your previous draft is still here."}
        </p>
      ) : null}

      {hasDraft && (
        <div className="mt-6 space-y-4 rounded-lg border border-border bg-muted/20 p-4">
          <h3 ref={draftHeading} tabIndex={-1} className="workspace-title">
            Editable draft
          </h3>
          <EditableDraft
            key={shown.version}
            draft={shown.draft}
            pending={pending}
          />
        </div>
      )}
    </section>
  );
}

function EditableDraft({
  draft,
  pending,
}: {
  draft: OutreachAssistantState;
  pending: boolean;
}) {
  const subjectRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [feedback, setFeedback] = useState("");
  const [copying, setCopying] = useState(false);
  async function copyDraft() {
    setCopying(true);
    try {
      await navigator.clipboard.writeText(
        `Subject: ${subjectRef.current?.value ?? ""}\n\n${bodyRef.current?.value ?? ""}`,
      );
      setFeedback("Draft copied.");
    } catch {
      setFeedback(
        "Copy wasn’t available. Select the subject and body to copy them manually.",
      );
    } finally {
      setCopying(false);
    }
  }
  return (
    <div className="grid gap-4" onInput={() => setFeedback("")}>
      <p role="status" className="text-sm text-muted-foreground">
        Draft ready for review. Edits are lost when you leave this page.
      </p>
      <label className="text-sm font-medium text-foreground">
        Subject
        <input
          className="workspace-field mt-2"
          defaultValue={draft.subject}
          readOnly={pending}
          ref={subjectRef}
        />
      </label>
      <label className="text-sm font-medium text-foreground">
        Body
        <textarea
          className="workspace-field mt-2 min-h-80 leading-6"
          defaultValue={draft.body}
          readOnly={pending}
          ref={bodyRef}
        />
      </label>
      <button
        className="workspace-secondary w-fit"
        disabled={copying}
        onClick={copyDraft}
        type="button"
      >
        <Copy aria-hidden="true" className="h-4 w-4" />
        {copying ? "Copying…" : "Copy draft"}
      </button>
      <span role="status" className="text-sm">
        {feedback}
      </span>
    </div>
  );
}
