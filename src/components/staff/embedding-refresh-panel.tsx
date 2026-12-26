"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  refreshEmbeddingsAction,
  type EmbeddingRefreshActionState,
} from "@/app/dashboard/staff/embeddings/actions";

const initialState: EmbeddingRefreshActionState = { error: null, result: null };

function SubmitButton({ more }: { more: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className="workspace-action" disabled={pending} type="submit">
      {pending ? "Refreshing…" : more ? "Continue refresh" : "Refresh batch"}
    </button>
  );
}

export function EmbeddingRefreshPanel() {
  const [state, action] = useActionState(refreshEmbeddingsAction, initialState);
  const [scope, setScope] = useState("all");
  const result = state.result?.scope === scope ? state.result : null;
  return (
    <section className="workspace-panel">
      <p className="mb-4 max-w-prose text-sm text-muted-foreground">
        Each batch sends up to eight new or changed text records to the
        configured embedding provider. Selecting all record types allows up to
        two of each. Current records and empty text are skipped. Choose the same
        scope again to resume.
      </p>
      <form action={action} className="grid gap-4 md:grid-cols-[1fr_auto]">
        <label className="text-sm font-medium text-foreground">
          Refresh scope
          <select
            className="workspace-field mt-2"
            value={scope}
            onChange={(event) => setScope(event.target.value)}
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
          <SubmitButton more={Boolean(result?.more)} />
        </div>
      </form>
      <div role="status" aria-live="polite" className="mt-4 text-sm">
        {state.error ? (
          <p className="text-error">{state.error}</p>
        ) : result?.busy ? (
          <p>Another batch is running. Wait a minute before trying again.</p>
        ) : result?.unavailable ? (
          <p>
            The embedding provider is unavailable. Deterministic matching
            remains active.
          </p>
        ) : result ? (
          <p>
            {result.failed
              ? "The provider did not return a vector. Check its status before retrying. Earlier successful updates are saved."
              : result.skipped
                ? "Some sources changed during this batch. Continue to check them again."
                : result.more
                  ? "The batch finished. More records need a refresh."
                  : "No more nonempty records need a refresh in this scope."}
          </p>
        ) : null}
      </div>
      {result && !result.busy && !result.unavailable ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <ResultPill label="Missing" value={result.missing} />
          <ResultPill label="Stale" value={result.stale} />
          <ResultPill label="Created" value={result.created} />
          <ResultPill label="Updated" value={result.updated} />
          <ResultPill label="Skipped" value={result.skipped} />
          <ResultPill label="Failed" value={result.failed} />
        </div>
      ) : null}
    </section>
  );
}
function ResultPill({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4">
      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-lg font-semibold text-foreground">{value}</p>
    </div>
  );
}
