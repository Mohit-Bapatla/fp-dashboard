"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";

import { submitStudentApplication } from "@/app/dashboard/student/opportunities/[opportunityId]/apply/actions";
import {
  applicationStatementMaxLength,
  emptyStudentApplicationActionState,
} from "@/lib/student/application-validation";
import { WorkspaceSelect } from "@/components/student/workspace-select";
import type { WorkspaceOptions } from "@/lib/student/workspace-options";
import { formatResumeDate } from "@/lib/student/resume-date";

type StudentApplicationFormProps = {
  detailHref: string;
  directoryQuery: string;
  opportunityId: string;
  recommendationSource?: string;
  resumes: WorkspaceOptions;
  resumeViewer: string;
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className="workspace-action" disabled={pending} type="submit">
      {pending ? "Submitting…" : "Submit application"}
    </button>
  );
}

export function StudentApplicationForm({
  detailHref,
  directoryQuery,
  opportunityId,
  recommendationSource,
  resumes,
  resumeViewer,
}: StudentApplicationFormProps) {
  const [state, action] = useActionState(
    submitStudentApplication,
    emptyStudentApplicationActionState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const formErrorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const invalidControl = formRef.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );

    if (invalidControl) {
      const focusTarget = invalidControl.matches("input, select, textarea")
        ? invalidControl
        : invalidControl.querySelector<HTMLElement>(
            "input, select, textarea, button",
          );

      focusTarget?.focus();
      return;
    }

    if (state.formError) {
      formErrorRef.current?.focus();
    }
  }, [state.fieldErrors, state.formError]);

  return (
    <form action={action} className="space-y-6" ref={formRef}>
      <input name="opportunityId" type="hidden" value={opportunityId} />
      <input name="directoryQuery" type="hidden" value={directoryQuery} />
      <input
        name="recommendationSource"
        type="hidden"
        value={recommendationSource ?? ""}
      />

      {state.formError ? (
        <p
          className="rounded-lg border border-error/40 bg-error/10 px-3 py-2 text-sm text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error focus-visible:ring-offset-2"
          ref={formErrorRef}
          role="alert"
          tabIndex={-1}
        >
          {state.formError}
        </p>
      ) : null}

      <fieldset>
        <legend
          className="text-base font-semibold text-foreground"
          id="resume-selection-label"
        >
          Select resume
        </legend>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Choose a resume to attach to your application.
        </p>
        {resumes.hasNext ? (
          <WorkspaceSelect
            initial={resumes}
            viewer={resumeViewer}
            label="Resume file"
            placeholder="Choose a resume"
            name="resumeId"
            defaultFirst
            invalid={Boolean(state.fieldErrors.resumeId)}
            required
          />
        ) : (
          <div
            aria-describedby={
              state.fieldErrors.resumeId ? "resumeId-error" : undefined
            }
            aria-invalid={Boolean(state.fieldErrors.resumeId)}
            aria-labelledby="resume-selection-label"
            aria-required="true"
            className="mt-4 space-y-3"
            role="radiogroup"
          >
            {resumes.items.map((resume, index) => (
              <label
                className="flex cursor-pointer gap-3 rounded-xl border border-border p-4 transition hover:bg-muted has-checked:border-primary has-checked:bg-muted"
                key={resume.id}
              >
                <input
                  aria-describedby={
                    state.fieldErrors.resumeId ? "resumeId-error" : undefined
                  }
                  className="mt-0.5 size-5 shrink-0 accent-primary"
                  defaultChecked={
                    state.values.resumeId
                      ? state.values.resumeId === resume.id
                      : index === 0
                  }
                  id={`resume-${resume.id}`}
                  name="resumeId"
                  required
                  type="radio"
                  value={resume.id}
                />
                <span>
                  <span className="block text-sm font-semibold text-foreground">
                    {resume.label}
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {resume.updatedAt
                      ? "Updated " + formatResumeDate(resume.updatedAt)
                      : ""}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}
        {state.fieldErrors.resumeId ? (
          <p className="mt-2 text-sm text-error" id="resumeId-error">
            {state.fieldErrors.resumeId}
          </p>
        ) : null}
      </fieldset>

      <label className="block text-base font-semibold text-foreground">
        Short statement
        <span className="mt-2 block text-sm font-normal leading-6 text-muted-foreground">
          Optional. Tell the team about your interest in this opportunity.
        </span>
        <textarea
          aria-describedby={
            state.fieldErrors.statement ? "statement-error" : undefined
          }
          aria-invalid={Boolean(state.fieldErrors.statement)}
          className="workspace-field mt-3"
          defaultValue={state.values.statement}
          id="statement"
          maxLength={applicationStatementMaxLength}
          name="statement"
          placeholder="What draws you to this program?"
          rows={6}
        />
      </label>
      {state.fieldErrors.statement ? (
        <p className="text-sm text-error" id="statement-error">
          {state.fieldErrors.statement}
        </p>
      ) : null}

      <p className="text-sm leading-6 text-muted-foreground">
        Submitting sends your application with your selected resume and any
        statement you added. Check both before continuing.
      </p>
      <div className="flex flex-wrap gap-3">
        <SubmitButton />
        <Link className="workspace-secondary" href={detailHref}>
          Back to opportunity
        </Link>
      </div>
    </form>
  );
}
