"use client";

import { useActionState, useState } from "react";
import { SubmitAction } from "@/components/dashboard/submit-action";

import { embeddingScopes } from "@/lib/matching/embedding-scopes";

import {
  refreshEmbeddingsAction,
  type EmbeddingRefreshActionState,
} from "@/app/dashboard/staff/embeddings/actions";

const initialState: EmbeddingRefreshActionState = {
  error: null,
  result: null,
};

export function EmbeddingRefreshPanel() {
  const [state, action, pending] = useActionState(
    refreshEmbeddingsAction,
    initialState,
  );
  const [scope, setScope] = useState("");
  const result = state.scope === scope ? state.result : null;
  return (
    <section className="workspace-panel">
      <h2 className="workspace-title">Refresh missing or stale records</h2>
      <p
        id="scope-help"
        className="mt-2 max-w-prose text-sm leading-6 text-muted-foreground"
      >
        Choose the smallest group you need. A refresh can send record text to
        OpenAI and incur usage charges. A batch includes up to eight new or
        changed records, or two per type across all groups. Current and empty
        records are skipped.
      </p>
      <form
        action={action}
        className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]"
      >
        <label className="text-sm font-medium text-foreground">
          Refresh scope
          <select
            className="workspace-field mt-2"
            value={scope}
            onChange={(event) => setScope(event.target.value)}
            name="scope"
            aria-describedby="scope-help"
            required
            disabled={pending}
          >
            <option disabled value="">
              Choose a group
            </option>
            {Object.entries(embeddingScopes).map(([scope, label]) => (
              <option key={scope} value={scope}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <SubmitAction
            pendingLabel="Refreshing…"
            review={{
              heading: "Refresh embeddings?",
              subject: "Semantic matching",
              selection: "scope",
              selectionLabel: "Group",
              explanation:
                "This can send text from missing or changed records to OpenAI, incur charges and update stored embeddings.",
              confirm: "Refresh embeddings",
            }}
          >
            {result?.more ? "Review next batch" : "Review refresh"}
          </SubmitAction>
        </div>
      </form>

      {state.error && (!state.scope || state.scope === scope) ? (
        <p
          role="alert"
          className="mt-4 rounded-md border border-error/40 bg-error/10 px-3 py-2 text-sm text-error"
        >
          {state.error}
        </p>
      ) : null}

      <div role="status" aria-live="polite">
        {result && state.scope && (
          <div className="mt-5 text-sm leading-6">
            <h3 className="font-semibold">
              Last batch · {embeddingScopes[state.scope]}
            </h3>
            {result.busy ? (
              <p>
                Another batch is running. Wait a minute before trying again.
              </p>
            ) : result.unavailable ? (
              <p>
                The embedding provider is unavailable. Deterministic matching
                remains active.
              </p>
            ) : (
              <>
                <div className="mt-3 grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
                  <ResultPill label="Missing" value={result.missing} />
                  <ResultPill label="Stale" value={result.stale} />
                  <ResultPill label="Created" value={result.created} />
                  <ResultPill label="Updated" value={result.updated} />
                  <ResultPill label="Skipped" value={result.skipped} />
                  <ResultPill label="Failed" value={result.failed} />
                </div>
                <p className="mt-2 text-muted-foreground">
                  {result.failed
                    ? "The provider did not return a vector. Check its status before retrying. Earlier successful updates are saved."
                    : result.skipped
                      ? "Some sources changed during this batch. Continue to check them again."
                      : result.more
                        ? "More records need an update. Review the next batch to continue."
                        : "No more nonempty records need a refresh in this group."}
                </p>
              </>
            )}
          </div>
        )}
      </div>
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
