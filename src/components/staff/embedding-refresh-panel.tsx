"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import {
  refreshEmbeddingsAction,
  type EmbeddingRefreshActionState,
} from "@/app/dashboard/staff/embeddings/actions";

const initialState: EmbeddingRefreshActionState = {
  error: null,
  result: null,
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className="workspace-action" disabled={pending} type="submit">
      {pending ? "Refreshing..." : "Refresh embeddings"}
    </button>
  );
}

export function EmbeddingRefreshPanel() {
  const [state, action] = useActionState(refreshEmbeddingsAction, initialState);

  return (
    <section className="workspace-panel">
      <form action={action} className="grid gap-4 md:grid-cols-[1fr_auto]">
        <label className="text-sm font-medium text-foreground">
          Refresh scope
          <select
            className="workspace-field mt-2"
            defaultValue="all"
            name="scope"
          >
            <option value="all">All supported records</option>
            <option value="OPPORTUNITY">Opportunities</option>
            <option value="STUDENT_PROFILE">Student profiles</option>
            <option value="RESUME">Resumes</option>
            <option value="PARTNER_ORGANIZATION">Partner organizations</option>
          </select>
        </label>
        <div className="flex items-end">
          <SubmitButton />
        </div>
      </form>

      {state.error ? (
        <p className="mt-4 rounded-md border border-error/40 bg-error/10 px-3 py-2 text-sm text-error">
          {state.error}
        </p>
      ) : null}

      {state.result ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <ResultPill label="Missing" value={state.result.missing} />
          <ResultPill label="Stale" value={state.result.stale} />
          <ResultPill label="Created" value={state.result.created} />
          <ResultPill label="Updated" value={state.result.updated} />
          <ResultPill label="Skipped" value={state.result.skipped} />
          <ResultPill
            label="OpenAI"
            value={state.result.unavailable ? "Unavailable" : "Available"}
          />
        </div>
      ) : null}
    </section>
  );
}

function ResultPill({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4">
      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-lg font-semibold text-foreground">{value}</p>
    </div>
  );
}
