"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";

import { SubmitAction } from "@/components/dashboard/submit-action";
import { useRetainedForm } from "@/components/dashboard/use-retained-form";
import type { PlanSaveFailure } from "@/lib/student/application-workspace";
import s from "./application-workspace.module.css";

const feedback = {
  conflict:
    "This plan changed in another tab. Copy any edits you want to keep, then reload to review the latest version.",
  error: "We could not save your workspace. Check your changes and try again.",
  invalid_date: "Choose a valid target date and try again.",
  rate_limited: "Too many updates were attempted. Wait a moment and try again.",
  unavailable:
    "This plan is no longer editable. Copy any changes you want to keep before reloading.",
  saved: "Workspace saved.",
} as const;

type Props = {
  saveAction: (
    previous: PlanSaveFailure | null,
    data: FormData,
  ) => Promise<PlanSaveFailure | null>;
  initialStatus?: string;
  reference: string | null;
  editable: boolean;
  children: ReactNode;
};

export function WorkspacePlanForm({
  saveAction,
  initialStatus,
  reference,
  editable,
  children,
}: Props) {
  const [failure, submit, pending] = useActionState(saveAction, null);
  const form = useRetainedForm();
  const alert = useRef<HTMLParagraphElement>(null);
  const status = failure?.status ?? initialStatus;
  const message =
    status && Object.hasOwn(feedback, status)
      ? feedback[status as keyof typeof feedback]
      : null;
  const code = failure ? failure.reference : reference;
  const blocked =
    failure?.status === "conflict" || failure?.status === "unavailable";

  useEffect(() => {
    if (!failure || pending || !alert.current) return;
    alert.current.focus({ preventScroll: true });
    alert.current.scrollIntoView({ block: "center", behavior: "instant" });
  }, [failure, pending]);

  // Keep only the fields already present in this tab. Never put a student’s
  // draft in storage, a retry URL, an action reply or a second form.
  return (
    <form
      id="workspace-plan"
      ref={form}
      action={submit}
      className={s.editor}
      aria-busy={pending}
    >
      {message && !pending && (
        <p
          className={
            status === "saved" ? "workspace-positive" : "workspace-flag"
          }
          role={status === "saved" ? "status" : "alert"}
          tabIndex={-1}
          ref={alert}
        >
          {message}
          {status === "error" && code
            ? " If the problem continues, contact support with reference " +
              code +
              "."
            : ""}
        </p>
      )}
      <fieldset disabled={!editable || pending}>
        <legend className="sr-only">Your application plan</legend>
        <div>
          <div>
            <h2>Your plan</h2>
            <p>
              Your target date and notes stay private. Completing required tasks
              updates your progress and next action.
            </p>
          </div>
          <div>
            {children}
            {editable && (
              <SubmitAction
                disabled={blocked}
                pendingLabel="Saving workspace…"
                className="workspace-action mt-4"
              >
                {failure && !blocked ? "Try saving again" : "Save workspace"}
              </SubmitAction>
            )}
          </div>
        </div>
      </fieldset>
      {!editable && (
        <p className="mt-3">
          You can review this plan. Editing ends when the application leaves
          preparation.
        </p>
      )}
    </form>
  );
}
