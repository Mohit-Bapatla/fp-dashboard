"use client";

import { useActionState, useState } from "react";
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
  title,
}: StudentTaskControlsProps) {
  const [statusState, statusAction, statusPending] = useActionState(
    updateStudentApplicationTaskStatus,
    initialState,
  );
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
  const hasGenericStatusControls =
    !completionRequiresApplicationAction || !closed;

  return (
    <div className="mt-3 space-y-3">
      {completionRequiresApplicationAction ? (
        <p className="text-sm leading-6 text-muted-foreground">
          {closed
            ? "This completion was recorded by the submission workflow and cannot be reopened here."
            : "Use Open action to submit or confirm your application. Only that step can mark this task complete."}
        </p>
      ) : null}

      {hasGenericStatusControls ? (
        <div
          onSubmitCapture={() => setLastAction("status")}
          aria-label="Task status controls"
          className="flex flex-wrap gap-2"
          role="group"
        >
          {closed ? (
            <StatusButton
              action={statusAction}
              disabled={statusPending}
              label={statusPending ? "Reopening" : "Reopen"}
              status="NOT_STARTED"
              taskId={taskId}
            />
          ) : (
            <>
              {!completionRequiresApplicationAction ? (
                <StatusButton
                  action={statusAction}
                  disabled={statusPending}
                  label={statusPending ? "Updating" : "Complete"}
                  primary
                  status="COMPLETE"
                  taskId={taskId}
                />
              ) : null}
              {status === "NOT_STARTED" ? (
                <StatusButton
                  action={statusAction}
                  disabled={statusPending}
                  label="Start"
                  status="IN_PROGRESS"
                  taskId={taskId}
                />
              ) : null}
              {status !== "BLOCKED" ? (
                <StatusButton
                  action={statusAction}
                  disabled={statusPending}
                  label="Mark blocked"
                  status="BLOCKED"
                  taskId={taskId}
                />
              ) : (
                <StatusButton
                  action={statusAction}
                  disabled={statusPending}
                  label="Clear blocker"
                  status="IN_PROGRESS"
                  taskId={taskId}
                />
              )}
              {!required ? (
                <StatusButton
                  action={statusAction}
                  disabled={statusPending}
                  label="Skip"
                  status="SKIPPED"
                  taskId={taskId}
                />
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {customTaskEditable ? (
        <details className="workspace-disclosure border-t border-border">
          <summary className="cursor-pointer text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
            Edit or delete private task
          </summary>
          <form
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
                subject: title,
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
