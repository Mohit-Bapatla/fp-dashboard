"use client";

import { useActionState } from "react";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { useRetainedForm } from "@/components/dashboard/use-retained-form";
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
  const form = useRetainedForm();
  const { result } = state;
  const outstanding = result
    ? result.missing + result.stale - result.created - result.updated
    : 0;

  return (
    <section className="workspace-panel">
      <h2 className="workspace-title">Refresh missing or stale records</h2>
      <p
        id="scope-help"
        className="mt-2 max-w-prose text-sm leading-6 text-muted-foreground"
      >
        Choose the smallest group you need. A refresh can send record text to
        OpenAI and incur usage charges. Up-to-date records are skipped.
      </p>
      <form
        ref={form}
        action={action}
        className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]"
      >
        <label className="text-sm font-medium text-foreground">
          Refresh scope
          <select
            className="workspace-field mt-2"
            defaultValue=""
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
            Review refresh
          </SubmitAction>
        </div>
      </form>

      {state.error ? (
        <p
          role="alert"
          className="mt-4 rounded-md border border-error/40 bg-error/10 px-3 py-2 text-sm text-error"
        >
          {state.error}
        </p>
      ) : null}

      {state.result && state.scope ? (
        <div role="status" className="mt-5">
          <h3 className="text-sm font-semibold">
            Last refresh · {embeddingScopes[state.scope]}
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <ResultPill
              label="Initially missing"
              value={state.result.missing}
            />
            <ResultPill label="Initially stale" value={state.result.stale} />
            <ResultPill label="Created" value={state.result.created} />
            <ResultPill label="Updated" value={state.result.updated} />
            <ResultPill label="Skipped" value={state.result.skipped} />
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Skipped includes records that were already current.
            {outstanding > 0 &&
              ` ${outstanding} ${outstanding === 1 ? "record still needs" : "records still need"} an update.`}
            {state.result.unavailable && " OpenAI was unavailable."}
          </p>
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
