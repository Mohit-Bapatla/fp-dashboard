"use client";

import { WorkspaceSelect } from "@/components/student/workspace-select";
import type { WorkspaceOptions } from "@/lib/student/workspace-options";
import { useActionState, useEffect, useRef } from "react";

import {
  createStudentCustomApplicationTask,
  type StudentTaskActionState,
} from "@/app/dashboard/student/tasks/actions";

const initialState: StudentTaskActionState = {
  error: null,
  success: null,
};

export function StudentCustomTaskForm({
  applications,
  viewer,
}: {
  applications: WorkspaceOptions;
  viewer: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(
    createStudentCustomApplicationTask,
    initialState,
  );

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    // React also resets when an action returns a validation error. Capture
    // that reset before the application picker sees it. Clear the draft
    // only on a successful result, including consecutive successful adds.
    if (state.success) form.reset();
    const retain = (event: Event) => event.preventDefault();
    form.addEventListener("reset", retain, true);
    return () => form.removeEventListener("reset", retain, true);
  }, [state]);

  if (applications.items.length === 0) {
    return (
      <p className="mt-4 rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
        Start an application workspace before adding a private task.
      </p>
    );
  }

  return (
    <form action={action} className="mt-5 space-y-4" ref={formRef}>
      <div className="grid gap-4 md:grid-cols-2">
        <WorkspaceSelect
          initial={applications}
          viewer={viewer}
          name="applicationId"
          label="Application"
          placeholder="Choose an application"
          required
          clearOnReset
        />
        <label className="block text-sm font-medium text-foreground">
          Due date (optional)
          <input className="workspace-field mt-2" name="dueAt" type="date" />
        </label>
      </div>
      <label className="block text-sm font-medium text-foreground">
        Task title
        <input
          className="workspace-field mt-2"
          maxLength={240}
          name="title"
          required
        />
      </label>
      <label className="block text-sm font-medium text-foreground">
        Private description (optional)
        <textarea
          className="workspace-field mt-2"
          maxLength={2000}
          name="description"
          rows={3}
        />
      </label>
      <label className="flex min-h-10 items-center gap-3 text-sm text-foreground">
        <input
          className="h-4 w-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          defaultChecked
          name="required"
          type="checkbox"
        />
        Include this task in calculated progress
      </label>
      <button className="workspace-action" disabled={pending} type="submit">
        {pending ? "Adding task" : "Add private task"}
      </button>
      {state.error ? (
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          role="alert"
        >
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p
          aria-live="polite"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
        >
          {state.success}
        </p>
      ) : null}
    </form>
  );
}
