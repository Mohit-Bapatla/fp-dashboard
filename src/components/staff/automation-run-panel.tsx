"use client";

import { useActionState } from "react";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { RecordTable } from "@/components/dashboard/record-table";

import {
  runOperationalWorkflowsAction,
  type AutomationRunActionState,
} from "@/app/dashboard/staff/automations/actions";

const initialState: AutomationRunActionState = {
  error: null,
  result: null,
};

export function AutomationRunPanel() {
  const [state, formAction, isPending] = useActionState(
    runOperationalWorkflowsAction,
    initialState,
  );
  const result = state.result;

  return (
    <section className="workspace-panel">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="workspace-title">Run operational workflows</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Manually checks expired opportunities, stale placement requests, due
            follow-ups, delayed application reviews, and overdue outreach tasks.
            Running these checks can update records and create in-app
            notifications. No email is sent.
          </p>
        </div>
        <form action={formAction}>
          <SubmitAction
            pendingLabel="Running…"
            disabled={isPending}
            review={{
              heading: "Run operational workflows?",
              subject: "Manual check",
              explanation:
                "This can update records and create in-app notifications. No email is sent.",
              confirm: "Run workflow checks",
            }}
          >
            Run workflow checks
          </SubmitAction>
        </form>
      </div>

      {state.error ? (
        <p
          className="workspace-caution mt-5 rounded-md border px-3 py-2 text-sm"
          role="alert"
        >
          {state.error}
        </p>
      ) : null}

      {result ? (
        <div className="mt-5 rounded-lg border border-border bg-muted/30 p-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <AutomationMetric label="Scanned" value={result.totals.scanned} />
            <AutomationMetric label="Changed" value={result.totals.changed} />
            <AutomationMetric
              label="Notifications"
              value={result.totals.notificationsCreated}
            />
            <AutomationMetric label="Deduped" value={result.totals.deduped} />
            <AutomationMetric
              label="Duration"
              value={`${result.durationMs}ms`}
            />
          </div>

          <div className="mt-4">
            <RecordTable
              label="Operational workflow run results"
              rows={result.results.map((record) => ({
                ...record,
                id: record.rule,
              }))}
              columns={[
                {
                  label: "Rule",
                  width: "36%",
                  render: (record) => formatRuleName(record.rule),
                },
                { label: "Scanned", render: (record) => record.scanned },
                { label: "Changed", render: (record) => record.changed },
                {
                  label: "Notified",
                  render: (record) => record.notificationsCreated,
                },
                { label: "Skipped", render: (record) => record.deduped },
              ]}
            />
          </div>

          {result.errors.length > 0 ? (
            <div
              role="alert"
              className="workspace-caution mt-4 rounded-md border px-3 py-2 text-sm"
            >
              {result.errors.join(" ")}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function AutomationMetric({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-md border border-border bg-background p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-xl font-semibold text-foreground">{value}</p>
    </div>
  );
}

function formatRuleName(rule: string) {
  return rule
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (character) => character.toUpperCase());
}
