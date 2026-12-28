"use client";

import { useActionState, useState } from "react";
import { ChevronDown } from "lucide-react";
import styles from "./task-plan.module.css";
import { useRetainedForm } from "@/components/dashboard/use-retained-form";
import { SubmitAction } from "@/components/dashboard/submit-action";

import {
  deleteStudentCustomApplicationTask,
  updateStudentCustomApplicationTask,
  updateStudentApplicationTaskStatus,
  type StudentTaskActionState,
} from "@/app/dashboard/student/tasks/actions";
import type { ApplicationTaskStatus } from "@/generated/prisma/enums";

const initialState: StudentTaskActionState = {
  error: null,
  success: null,
};

type StudentTaskControlsProps = {
  completionRequiresApplicationAction: boolean;
  customTaskEditable: boolean;
  description: string | null;
  dueAt: string | null;
  required: boolean;
  status: ApplicationTaskStatus;
  taskId: string;
  opportunityTitle?: string;
  title: string;
};

export function StudentTaskControls({
  completionRequiresApplicationAction,
  customTaskEditable,
  description,
  dueAt,
  required,
  status,
  taskId,
  opportunityTitle,
  title,
}: StudentTaskControlsProps) {
  const [statusState, statusAction, statusPending] = useActionState(
    updateStudentApplicationTaskStatus,
    initialState,
  );
  const editForm = useRetainedForm();
  const [editState, editAction, editPending] = useActionState(
    updateStudentCustomApplicationTask,
    initialState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteStudentCustomApplicationTask,
    initialState,
  );
  const [lastAction, setLastAction] = useState<"status" | "edit" | "delete">(
    "status",
  );
  const feedback = {
    status: statusState,
    edit: editState,
    delete: deleteState,
  }[lastAction];
  const pending = statusPending || editPending || deletePending;
  const closed = status === "COMPLETE" || status === "SKIPPED";
  const choices = taskStatusChoices(
    status,
    required,
    completionRequiresApplicationAction,
  );
  const primary = choices.find((choice) => choice.primary);
  const secondary = choices.filter((choice) => !choice.primary);
  const renderChoice = (choice: TaskChoice) => (
    <StatusButton
      key={choice.status}
      action={statusAction}
      disabled={pending}
      label={choice.label}
      primary={choice.primary}
      status={choice.status}
      taskId={taskId}
    />
  );

  return (
    <div className="mt-3 space-y-3">
      {completionRequiresApplicationAction ? (
        <p className="text-sm leading-6 text-muted-foreground">
          {closed
            ? "This completion was recorded by the submission workflow and cannot be reopened here."
            : "Open the application to submit or confirm it. Only that step can mark this task complete."}
        </p>
      ) : null}

      {choices.length > 0 && (
        <div
          onSubmitCapture={() => setLastAction("status")}
          aria-label="Task status controls"
          className={styles.controls}
          role="group"
        >
          {primary && renderChoice(primary)}
          {!primary && secondary.length === 1 && renderChoice(secondary[0])}
          {secondary.length > (primary ? 0 : 1) && (
            <details
              className={styles.more}
              onKeyDown={(event) => {
                const panel = event.currentTarget;
                if (event.key === "Escape" && panel.open) {
                  event.preventDefault();
                  panel.open = false;
                  panel.querySelector("summary")?.focus();
                }
              }}
            >
              <summary className="workspace-secondary">
                {primary ? "More" : "Task options"}
                <span className="sr-only"> for {title}</span>
                <ChevronDown size={16} aria-hidden />
              </summary>
              <div>{secondary.map(renderChoice)}</div>
            </details>
          )}
          {statusPending && (
            <span role="status" className="text-sm text-muted-foreground">
              Updating task…
            </span>
          )}
        </div>
      )}

      {customTaskEditable ? (
        <details className="workspace-disclosure border-t border-border">
          <summary className="cursor-pointer text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
            Edit or delete private task
          </summary>
          <form
            ref={editForm}
            action={editAction}
            onSubmit={() => setLastAction("edit")}
            className="mt-4 grid gap-4"
          >
            <input name="taskId" type="hidden" value={taskId} />
            <label className="block text-sm font-medium text-foreground">
              Title
              <input
                className="workspace-field mt-1"
                defaultValue={title}
                maxLength={240}
                name="title"
                required
              />
            </label>
            <label className="block text-sm font-medium text-foreground">
              Private description
              <textarea
                className="workspace-field mt-1 min-h-24"
                defaultValue={description ?? ""}
                maxLength={2000}
                name="description"
              />
            </label>
            <label className="block text-sm font-medium text-foreground">
              Due date
              <input
                className="workspace-field mt-1"
                defaultValue={dueAt ?? ""}
                name="dueAt"
                type="date"
              />
            </label>
            <button
              className="workspace-secondary sm:justify-self-start"
              disabled={editPending || deletePending}
              type="submit"
            >
              {editPending ? "Saving changes" : "Save changes"}
            </button>
          </form>
          <form
            action={deleteAction}
            onSubmit={() => setLastAction("delete")}
            className="mt-4 border-t border-border pt-4"
          >
            <input name="taskId" type="hidden" value={taskId} />
            <SubmitAction
              className="workspace-secondary border-error/40 text-error hover:bg-error/10"
              disabled={deletePending || editPending}
              pendingLabel="Deleting…"
              review={{
                heading: "Delete this private task?",
                subject: ["Saved task", title, opportunityTitle]
                  .filter(Boolean)
                  .join(" · "),
                explanation:
                  "This removes the saved task from your plan. You’ll lose any unsaved edits to it.",
                confirm: "Delete private task",
                destructive: true,
              }}
            >
              Delete private task
            </SubmitAction>
          </form>
        </details>
      ) : null}

      {!pending && feedback.error && (
        <p
          className="workspace-caution rounded-lg border px-3 py-2 text-sm"
          role="alert"
        >
          {feedback.error}
        </p>
      )}
      {!pending && feedback.success && (
        <p
          role="status"
          className="workspace-positive rounded-lg border px-3 py-2 text-sm"
        >
          {feedback.success}
        </p>
      )}
    </div>
  );
}

type TaskChoice = {
  label: string;
  status: ApplicationTaskStatus;
  primary?: boolean;
};

function taskStatusChoices(
  status: ApplicationTaskStatus,
  required: boolean,
  requiresSubmission: boolean,
): TaskChoice[] {
  if (status === "COMPLETE" || status === "SKIPPED")
    return requiresSubmission
      ? []
      : [{ label: "Reopen", status: "NOT_STARTED" }];

  const options: TaskChoice[] = [];
  if (status === "NOT_STARTED")
    options.push({
      label: "Start",
      status: "IN_PROGRESS",
      primary: !requiresSubmission,
    });
  if (status === "BLOCKED")
    options.push({
      label: "Clear blocker",
      status: "IN_PROGRESS",
      primary: true,
    });
  if (!requiresSubmission)
    options.push({
      label: "Complete",
      status: "COMPLETE",
      primary: status === "IN_PROGRESS",
    });
  if (status !== "BLOCKED")
    options.push({ label: "Mark blocked", status: "BLOCKED" });
  if (!required) options.push({ label: "Skip", status: "SKIPPED" });
  return options;
}

function StatusButton({
  action,
  disabled,
  label,
  primary = false,
  status,
  taskId,
}: {
  action: (payload: FormData) => void;
  disabled: boolean;
  label: string;
  primary?: boolean;
  status: ApplicationTaskStatus;
  taskId: string;
}) {
  return (
    <form action={action}>
      <input name="taskId" type="hidden" value={taskId} />
      <input name="status" type="hidden" value={status} />
      <button
        className={primary ? "workspace-action" : "workspace-secondary"}
        disabled={disabled}
        type="submit"
      >
        {label}
      </button>
    </form>
  );
}
