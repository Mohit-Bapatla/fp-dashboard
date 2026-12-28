"use client";

import { useActionState, useState } from "react";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { RecordTable } from "@/components/dashboard/record-table";

import {
  importCsvPreview,
  previewCsvImport,
  type CsvImportActionState,
} from "@/app/dashboard/admin/data-imports/actions";

const initialState: CsvImportActionState = {
  error: null,
  preview: null,
  summary: null,
};

const importTypeOptions = [
  {
    label: "Students",
    value: "students",
  },
  {
    label: "Partners",
    value: "partners",
  },
  {
    label: "Opportunities",
    value: "opportunities",
  },
];

const columnHints = {
  opportunities:
    "title, organizationName, type, specialty, description, location, remoteType, paidStatus, deadline, capacity, eligibilityRequirements, requiredDocuments, applicationInstructions",
  partners:
    "name, website, type, description, location, city, state, country, contactEmail, specialtyAreas, status",
  students:
    "email, firstName, lastName, school, gradeYear, major, graduationYear, city, state, country, interestedSpecialties, opportunityTypes",
};

export function DataImportPanel() {
  const [previewState, previewAction, previewPending] = useActionState(
    previewCsvImport,
    initialState,
  );
  const [importState, importAction, importPending] = useActionState(
    importCsvPreview,
    initialState,
  );
  // A newly edited CSV or fresh preview must never inherit an earlier
  // import's result, error message, or payload.
  const [importType, setImportType] = useState("students");
  const [stage, setStage] = useState<"input" | "preview" | "import">("preview");
  const preview =
    stage === "input" || previewPending ? null : previewState.preview;
  const summary =
    stage === "import" && !importPending ? importState.summary : null;
  const error =
    stage === "input" || previewPending || importPending
      ? null
      : stage === "import"
        ? importState.error
        : previewState.error;
  const importableCount =
    preview?.rows.filter((row) => row.importable && row.errors.length === 0)
      .length ?? 0;

  return (
    <div className="space-y-6">
      <section className="border-t border-border pt-5">
        <h2 className="workspace-title">Preview CSV import</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Paste CSV content or upload a CSV file. Uploaded files are parsed from
          the request and are not stored.
        </p>

        <form
          action={previewAction}
          onSubmit={() => setStage("preview")}
          onChange={() => setStage("input")}
          className="mt-5 grid gap-4"
        >
          <div
            className={
              importType === "opportunities"
                ? "grid gap-4 lg:grid-cols-[220px_220px_minmax(0,1fr)]"
                : "grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]"
            }
          >
            <label className="text-sm font-medium text-foreground">
              Import type
              <select
                className="workspace-field mt-2"
                name="importType"
                value={importType}
                onChange={(event) => setImportType(event.target.value)}
              >
                {importTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            {importType === "opportunities" && (
              <label className="text-sm font-medium text-foreground">
                Opportunity status
                <select
                  className="workspace-field mt-2"
                  name="defaultOpportunityStatus"
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PENDING_APPROVAL">Pending approval</option>
                </select>
              </label>
            )}
            <label className="text-sm font-medium text-foreground">
              Upload CSV
              <input
                accept=".csv,text/csv"
                className="workspace-field mt-2 file:mr-4 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary-foreground"
                name="csvFile"
                type="file"
              />
            </label>
          </div>

          <label className="text-sm font-medium text-foreground">
            Paste CSV
            <textarea
              className="workspace-field mt-2 min-h-56"
              name="csvText"
              placeholder="Paste CSV content with a header row"
            />
          </label>

          <details className="workspace-disclosure border-y border-border py-1">
            <summary>CSV columns by import type</summary>
            <div className="grid gap-3 text-sm leading-6 text-muted-foreground lg:grid-cols-3">
              <ColumnHint label="Students" value={columnHints.students} />
              <ColumnHint label="Partners" value={columnHints.partners} />
              <ColumnHint
                label="Opportunities"
                value={columnHints.opportunities}
              />
            </div>
          </details>

          <button
            className="workspace-action w-fit"
            disabled={previewPending || importPending}
            type="submit"
          >
            {previewPending ? "Parsing..." : "Preview import"}
          </button>
        </form>
      </section>

      {error ? (
        <p
          role="alert"
          className="workspace-caution rounded-md border px-3 py-2 text-sm"
        >
          {error}
        </p>
      ) : null}

      {preview ? (
        <section className="workspace-panel">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="workspace-title" id="csv-import-preview-heading">
                Preview rows
              </h2>
              <p role="status" className="mt-2 text-sm text-muted-foreground">
                {importableCount} of {preview.rows.length} rows are importable.
                Invalid and duplicate rows will be skipped.
              </p>
            </div>
            <form action={importAction} onSubmit={() => setStage("import")}>
              <input
                name="previewPayload"
                type="hidden"
                value={JSON.stringify(preview)}
              />
              <SubmitAction
                disabled={importPending || importableCount === 0}
                pendingLabel="Importing…"
                review={{
                  heading: "Import these rows?",
                  subject: `${importableCount} ${importableCount === 1 ? "row" : "rows"} · ${preview.importType}`,
                  explanation:
                    "This can create or update records. Invalid and duplicate rows will be skipped.",
                  confirm: "Import valid rows",
                }}
              >
                Import valid rows
              </SubmitAction>
            </form>
          </div>

          <div className="mt-5">
            <RecordTable
              label="CSV import preview"
              rows={preview.rows.map((row) => ({
                ...row,
                id: String(row.rowNumber),
              }))}
              columns={[
                { label: "Row", width: "4rem", render: (row) => row.rowNumber },
                {
                  label: "Status",
                  width: "8rem",
                  render: (row) =>
                    row.importable && row.errors.length === 0 ? (
                      <span className="workspace-badge workspace-positive">
                        Importable
                      </span>
                    ) : (
                      <span className="workspace-badge workspace-flag">
                        Skipped
                      </span>
                    ),
                },
                {
                  label: "Values",
                  render: (row) => (
                    <code className="text-sm">
                      {JSON.stringify(row.normalized)}
                    </code>
                  ),
                },
                {
                  label: "Issues",
                  width: "26%",
                  render: (row) =>
                    [...row.errors, ...row.warnings].join(" ") || "No issues",
                },
              ]}
            />
          </div>
        </section>
      ) : null}

      {summary ? (
        <section role="status" className="workspace-panel">
          <h2 className="workspace-title">Import summary</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <SummaryMetric label="Created" value={summary.created} />
            <SummaryMetric label="Updated" value={summary.updated} />
            <SummaryMetric
              label="Invalid skipped"
              value={summary.skippedInvalid}
            />
            <SummaryMetric
              label="Duplicates skipped"
              value={summary.skippedDuplicates}
            />
          </div>
          {summary.errors.length > 0 ? (
            <ul className="mt-4 space-y-2 text-sm text-error">
              {summary.errors.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

function ColumnHint({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <p className="font-medium text-foreground">{label}</p>
      <p className="mt-1">{value}</p>
    </div>
  );
}

function SummaryMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold text-foreground">{value}</p>
    </div>
  );
}
