"use client";

import { useRetainedForm } from "@/components/dashboard/use-retained-form";

import { useActionState, useEffect, useRef, useState } from "react";
import { SubmitAction } from "@/components/dashboard/submit-action";
import Link from "next/link";

import { submitStudentApplication } from "@/app/dashboard/student/opportunities/[opportunityId]/apply/actions";
import {
  applicationStatementMaxLength,
  emptyStudentApplicationActionState,
} from "@/lib/student/application-validation";
import { formatResumeDate } from "@/lib/student/resume-date";

type StudentApplicationFormProps = {
  detailHref: string;
  directoryQuery: string;
  opportunityId: string;
  opportunityTitle: string;
  organizationName: string;
  recommendationSource?: string;
  resumes: Array<{
    id: string;
    fileName: string;
    updatedAt: Date;
  }>;
};

export function StudentApplicationForm({
  detailHref,
  directoryQuery,
  opportunityId,
  opportunityTitle,
  organizationName,
  recommendationSource,
  resumes,
}: StudentApplicationFormProps) {
  const [state, action] = useActionState(
    submitStudentApplication,
    emptyStudentApplicationActionState,
  );
  const [resumeId, setResumeId] = useState(resumes[0]?.id ?? "");
  const [statement, setStatement] = useState("");
  const selectedResume = resumes.find((resume) => resume.id === resumeId);
  const formRef = useRetainedForm();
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
  }, [formRef, state.fieldErrors, state.formError]);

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
          {resumes.map((resume) => (
            <label
              className="flex cursor-pointer gap-3 rounded-xl border border-border p-4 transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-[var(--fp-sage)]"
              key={resume.id}
            >
              <input
                aria-describedby={
                  state.fieldErrors.resumeId ? "resumeId-error" : undefined
                }
                className="mt-0.5 size-5 shrink-0 accent-primary"
                checked={resume.id === resumeId}
                onChange={() => setResumeId(resume.id)}
                id={`resume-${resume.id}`}
                name="resumeId"
                required
                type="radio"
                value={resume.id}
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground">
                  {resume.fileName}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  Updated {formatResumeDate(resume.updatedAt)}
                </span>
              </span>
            </label>
          ))}
        </div>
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
            state.fieldErrors.statement
              ? "statement-count statement-error"
              : "statement-count"
          }
          aria-invalid={Boolean(state.fieldErrors.statement)}
          className="workspace-field mt-3"
          value={statement}
          onChange={(event) => setStatement(event.currentTarget.value)}
          id="statement"
          maxLength={applicationStatementMaxLength}
          name="statement"
          placeholder="What draws you to this program?"
          rows={6}
        />
      </label>
      <p
        className="-mt-4 text-right text-sm tabular-nums text-muted-foreground"
        id="statement-count"
      >
        {statement.length} / {applicationStatementMaxLength} characters
      </p>
      {state.fieldErrors.statement ? (
        <p className="text-sm text-error" id="statement-error">
          {state.fieldErrors.statement}
        </p>
      ) : null}

      <div
        className="border-t border-border pt-5 text-sm leading-6"
        aria-live="polite"
      >
        <p>
          Applying to <strong>{opportunityTitle}</strong> at{" "}
          <strong>{organizationName}</strong>
        </p>
        <p className="text-muted-foreground">
          {selectedResume ? (
            <>
              You’ll send {selectedResume.fileName}
              {statement.trim() ? " and your statement" : ""} with your
              application.
            </>
          ) : (
            "Select your resume before submitting."
          )}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <SubmitAction
          pendingLabel="Submitting…"
          disabled={!selectedResume}
          review={{
            heading: "Submit this application?",
            subject: opportunityTitle + " · " + organizationName,
            confirm: "Submit application",
            explanation: `You’re sending ${selectedResume?.fileName}${statement.trim() ? " and your statement" : ""} with this application.`,
          }}
        >
          Submit application
        </SubmitAction>
        <Link className="workspace-secondary" href={detailHref}>
          Back to opportunity
        </Link>
      </div>
    </form>
  );
}
