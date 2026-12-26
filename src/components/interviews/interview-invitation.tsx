"use client";

import { Plus, X } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";

import { useHydrated } from "@/hooks/use-hydrated";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { resolveSlot, type LocalSlot } from "@/lib/interviews/local-slots";

type Row = LocalSlot & { id: number };

const display = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});
const zone = display.resolvedOptions().timeZone;
const timeOnly = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});
const choiceLabel = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "longOffset",
});

function duration(start: Date, end: Date) {
  const minutes = (end.getTime() - start.getTime()) / 60_000;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return [
    hours ? hours + (hours === 1 ? " hour" : " hours") : "",
    remainder ? remainder + (remainder === 1 ? " minute" : " minutes") : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function InterviewInvitation({
  subject,
  children,
}: {
  subject: string;
  children: ReactNode;
}) {
  const interactive = useHydrated();
  const [rows, setRows] = useState<Row[]>([]);
  const sequence = useRef(0);
  const add = useRef<HTMLButtonElement>(null);
  const prefix = useId();
  const resolved = rows.map(resolveSlot);
  const summary = resolved.map(({ start, end, line }) =>
    line && start.instant && end.instant
      ? display.format(start.instant) +
        " – " +
        (start.instant.toDateString() === end.instant.toDateString()
          ? timeOnly
          : display
        ).format(end.instant) +
        " · " +
        duration(start.instant, end.instant)
      : null,
  );
  function update(id: number, fields: Partial<Row>) {
    setRows((all) =>
      all.map((row) => (row.id === id ? { ...row, ...fields } : row)),
    );
  }
  function focusRow(id?: number) {
    requestAnimationFrame(() =>
      (
        document.getElementById(prefix + "-" + id + "-start") ?? add.current
      )?.focus(),
    );
  }
  return (
    <>
      <div className="min-w-0">
        <p className="text-sm font-bold">
          Proposed times <span className="font-normal">(optional)</span>
        </p>
        <noscript>
          <label className="block text-sm">
            Enter one UTC range per line, such as 2027-02-16T15:00Z |
            2027-02-16T15:30Z.
            <textarea className="workspace-field mt-2" rows={3} name="slots" />
          </label>
        </noscript>
        {rows.length > 0 && (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter times in your device’s time zone (
              {zone.replaceAll("_", " ")}).
            </p>
            <input
              type="hidden"
              name="slots"
              value={resolved.map(({ line }) => line).join("\n")}
            />
          </>
        )}
        {rows.map((row, index) => {
          const id = prefix + "-" + row.id;
          return (
            <fieldset
              key={row.id}
              className="mt-3 min-w-0 border-t border-border pt-1"
            >
              <legend className="pr-2 text-sm font-bold">
                Option {index + 1}
              </legend>
              <div className="grid min-w-0 gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr))]">
                {(["start", "end"] as const).map((field) => {
                  const { choices, issue } = resolved[index][field];
                  const key = field === "start" ? "startChoice" : "endChoice";
                  const label = field === "start" ? "Start" : "End";
                  const control = id + "-" + field;
                  return (
                    <div className="min-w-0 text-sm" key={field}>
                      <label className="block font-semibold" htmlFor={control}>
                        {label}
                      </label>
                      <input
                        className="workspace-field mt-2 min-w-0 max-w-full"
                        type="datetime-local"
                        required
                        id={control}
                        onInvalid={(event) => {
                          if (!issue) return;
                          // The associated error is already visible and announced.
                          event.preventDefault();
                          const input = event.currentTarget;
                          if (
                            input.form?.querySelector(
                              "input:invalid,select:invalid,textarea:invalid",
                            ) === input
                          )
                            input.focus();
                        }}
                        aria-invalid={!!issue || undefined}
                        aria-describedby={
                          issue ? control + "-issue" : undefined
                        }
                        ref={(node) => {
                          node?.setCustomValidity(issue);
                        }}
                        onChange={(event) =>
                          update(row.id, {
                            [field]: event.currentTarget.value,
                            [key]: "",
                          })
                        }
                      />
                      {issue && (
                        <p
                          id={control + "-issue"}
                          className="mt-2 font-semibold text-destructive"
                          role="alert"
                        >
                          {issue}
                        </p>
                      )}
                      {choices.length > 1 && (
                        <label className="mt-3 block">
                          {label} time occurs twice. Choose an offset.
                          <select
                            required
                            className="workspace-field mt-2"
                            value={row[key]}
                            onChange={(event) =>
                              update(row.id, {
                                [key]: event.currentTarget.value,
                              })
                            }
                          >
                            <option value="">Choose time</option>
                            {choices.map((option, occurrence) => (
                              <option
                                key={option.toISOString()}
                                value={option.toISOString()}
                              >
                                {occurrence === 0 ? "First" : "Second"} ·{" "}
                                {choiceLabel.format(option)}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 text-sm">
                <span role="status" className="min-w-0 font-semibold">
                  {summary[index]}
                </span>
                <button
                  type="button"
                  className="workspace-link"
                  aria-label={"Remove option " + (index + 1)}
                  onClick={() => {
                    setRows(rows.filter((item) => item.id !== row.id));
                    focusRow((rows[index + 1] ?? rows[index - 1])?.id);
                  }}
                >
                  <X aria-hidden size={16} /> Remove
                </button>
              </div>
            </fieldset>
          );
        })}
        {interactive && (
          <button
            type="button"
            ref={add}
            className="workspace-secondary mt-2"
            onClick={() => {
              const id = ++sequence.current;
              setRows([
                ...rows,
                { id, start: "", end: "", startChoice: "", endChoice: "" },
              ]);
              focusRow(id);
            }}
          >
            <Plus aria-hidden size={16} />
            {rows.length ? "Add another time" : "Add a time"}
          </button>
        )}
      </div>
      {children}
      <SubmitAction
        className="workspace-action w-fit"
        pendingLabel="Requesting…"
        review={{
          heading: "Request an interview?",
          subject,
          explanation: (
            <>
              {summary.length
                ? summary.map((time, i) => (
                    <span key={rows[i].id} className="mb-2 block font-semibold">
                      {time}
                    </span>
                  ))
                : interactive
                  ? "No proposed times. "
                  : ""}
              This moves the application to Interview and notifies the student.
              The student can read the meeting details and notes.
            </>
          ),
          confirm: "Request interview",
        }}
      >
        Request interview
      </SubmitAction>
    </>
  );
}
