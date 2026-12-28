"use client";

import { LoaderCircle, Plus } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { addExternalOpportunity } from "@/app/dashboard/student/opportunities/add-external/actions";
import {
  emptyExternalOpportunityValues,
  type ExternalOpportunityActionState,
} from "@/lib/student/external-opportunity-validation";

const initialState: ExternalOpportunityActionState = {
  fieldErrors: {},
  formError: null,
  values: emptyExternalOpportunityValues,
};

const inputClass = "workspace-field mt-2";

function FieldError({ field, message }: { field: string; message?: string }) {
  return message ? (
    <span
      id={`external-${field}-error`}
      className="mt-2 block text-sm text-error"
      role="alert"
    >
      {message}
    </span>
  ) : null;
}

export function ExternalOpportunityForm() {
  const [state, action, pending] = useActionState(
    addExternalOpportunity,
    initialState,
  );

  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const node = form.current;
    const target =
      node?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      node?.querySelector<HTMLElement>('[role="alert"]');
    target?.focus();
  }, [state]);

  function attributes(field: keyof typeof state.values, help?: string) {
    const invalid = Boolean(state.fieldErrors[field]);
    return {
      name: field,
      "aria-invalid": invalid,
      "aria-describedby": invalid
        ? [help, `external-${field}-error`].filter(Boolean).join(" ")
        : help,
    };
  }

  return (
    <form action={action} className="space-y-6" ref={form}>
      <h2 className="workspace-title">Program details</h2>
      {state.formError ? (
        <div
          className="rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error"
          tabIndex={-1}
          role="alert"
        >
          {state.formError}
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block min-w-0 text-sm font-semibold md:col-span-2">
          Official source or application URL
          <input
            className={inputClass}
            defaultValue={state.values.sourceUrl}
            inputMode="url"
            {...attributes("sourceUrl", "source-url-help")}
            placeholder="https://hospital.example/apply"
            required
            type="url"
          />
          <span
            className="mt-2 block text-sm font-normal leading-6 text-muted-foreground"
            id="source-url-help"
          >
            Use a public link without login details. FP stores the address
            without visiting or publishing it.
          </span>
          <FieldError field="sourceUrl" message={state.fieldErrors.sourceUrl} />
        </label>

        <label className="block min-w-0 text-sm font-semibold">
          Opportunity title
          <input
            className={inputClass}
            defaultValue={state.values.title}
            maxLength={160}
            {...attributes("title")}
            required
          />
          <FieldError field="title" message={state.fieldErrors.title} />
        </label>

        <label className="block min-w-0 text-sm font-semibold">
          Organization name
          <input
            className={inputClass}
            defaultValue={state.values.organizationName}
            maxLength={160}
            {...attributes("organizationName")}
            required
          />
          <FieldError
            field="organizationName"
            message={state.fieldErrors.organizationName}
          />
        </label>

        <label className="block min-w-0 text-sm font-semibold">
          Opening date <span className="text-muted-foreground">(optional)</span>
          <input
            className={inputClass}
            defaultValue={state.values.opensAt}
            {...attributes("opensAt")}
            type="date"
          />
          <FieldError field="opensAt" message={state.fieldErrors.opensAt} />
        </label>

        <label className="block min-w-0 text-sm font-semibold">
          Deadline <span className="text-muted-foreground">(optional)</span>
          <input
            className={inputClass}
            defaultValue={state.values.deadline}
            {...attributes("deadline")}
            type="date"
          />
          <FieldError field="deadline" message={state.fieldErrors.deadline} />
        </label>

        <label className="block min-w-0 text-sm font-semibold">
          Location <span className="text-muted-foreground">(optional)</span>
          <input
            className={inputClass}
            defaultValue={state.values.location}
            maxLength={200}
            {...attributes("location")}
            placeholder="Dallas, TX or Virtual"
          />
          <FieldError field="location" message={state.fieldErrors.location} />
        </label>

        <label className="block min-w-0 text-sm font-semibold">
          Opportunity type
          <select
            className={inputClass}
            defaultValue={state.values.opportunityType}
            {...attributes("opportunityType")}
          >
            <option value="">Program (default)</option>
            <option value="INTERNSHIP">Internship</option>
            <option value="SHADOWING">Shadowing</option>
            <option value="RESEARCH">Research</option>
            <option value="VOLUNTEERING">Volunteering</option>
            <option value="MENTORSHIP">Mentorship</option>
            <option value="EVENT">Event</option>
            <option value="PROGRAM">Program</option>
          </select>
          <FieldError
            field="opportunityType"
            message={state.fieldErrors.opportunityType}
          />
        </label>
      </div>

      <fieldset className="workspace-form-section">
        <legend>Private preparation</legend>
        <div className="grid gap-5 md:grid-cols-2">
          <label className="block min-w-0 text-sm font-semibold">
            Required documents{" "}
            <span className="text-muted-foreground">(optional)</span>
            <textarea
              className={`${inputClass} min-h-28`}
              defaultValue={state.values.requiredDocuments}
              {...attributes("requiredDocuments", "documents-help")}
              placeholder="Resume&#10;Transcript&#10;Parent consent"
            />
            <span
              id="documents-help"
              className="mt-2 block text-sm font-normal leading-6 text-muted-foreground"
            >
              Separate documents with commas or new lines. Each becomes a
              private preparation task.
            </span>
            <FieldError
              field="requiredDocuments"
              message={state.fieldErrors.requiredDocuments}
            />
          </label>

          <label className="block min-w-0 text-sm font-semibold">
            Private notes{" "}
            <span className="text-muted-foreground">(optional)</span>
            <textarea
              className={`${inputClass} min-h-32`}
              defaultValue={state.values.notes}
              maxLength={5000}
              {...attributes("notes")}
              placeholder="Save details you want to remember. These notes remain private to your account."
            />
            <FieldError field="notes" message={state.fieldErrors.notes} />
          </label>
        </div>
      </fieldset>
      <fieldset className="space-y-4 rounded-xl bg-[var(--fp-sage)] p-5">
        <legend className="rounded-md bg-[var(--fp-sage)] px-2 text-sm font-semibold">
          After saving
        </legend>
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input
            className="mt-0.5 size-5 shrink-0 accent-primary"
            defaultChecked={state.values.createWorkspace}
            name="createWorkspace"
            type="checkbox"
          />
          <span>
            <span className="block font-medium">
              Create a preparation workspace
            </span>
            <span className="mt-1 block text-muted-foreground">
              Start tasks, choose a resume, and set an internal target now.
            </span>
          </span>
        </label>
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input
            className="mt-0.5 size-5 shrink-0 accent-primary"
            defaultChecked={state.values.requestVerification}
            name="requestVerification"
            type="checkbox"
          />
          <span>
            <span className="block font-medium">
              Submit the source for FP review
            </span>
            <span className="mt-1 block text-muted-foreground">
              This creates an admin review item. It does not publish your
              private record.
            </span>
          </span>
        </label>
      </fieldset>

      <div className="workspace-flag rounded-xl p-4 text-sm leading-6">
        <p className="font-semibold">Student-added external application</p>
        <p>
          Future Physicians hasn’t verified this listing. Check the host’s
          requirements and deadlines before applying.
        </p>
      </div>

      <button
        className="workspace-action w-full sm:w-auto"
        disabled={pending}
        type="submit"
      >
        {pending ? (
          <LoaderCircle
            aria-hidden="true"
            className="h-4 w-4 motion-safe:animate-spin"
          />
        ) : (
          <Plus aria-hidden="true" className="h-4 w-4" />
        )}
        {pending ? "Saving…" : "Add external opportunity"}
      </button>
    </form>
  );
}
