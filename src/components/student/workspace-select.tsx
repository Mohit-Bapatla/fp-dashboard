"use client";
import { useEffect, useRef, useState } from "react";
import { findWorkspaceOptions } from "@/app/dashboard/student/workspace-options";
import type {
  WorkspaceOption,
  WorkspaceOptions,
} from "@/lib/student/workspace-options";
import { formatResumeDate } from "@/lib/student/resume-date";

function optionText(item: WorkspaceOption) {
  return item.updatedAt
    ? item.label + " · " + formatResumeDate(item.updatedAt)
    : item.label;
}

export function WorkspaceSelect({
  initial,
  selection,
  viewer,
  name,
  label,
  placeholder,
  required = false,
  defaultFirst = false,
  invalid = false,
  clearOnReset = false,
}: {
  initial: WorkspaceOptions;
  selection?: {
    value: WorkspaceOption | null;
    onChange: (value: WorkspaceOption | null) => void;
  };
  viewer: string;
  name: "applicationId" | "resumeId";
  label: string;
  placeholder: string;
  required?: boolean;
  defaultFirst?: boolean;
  invalid?: boolean;
  clearOnReset?: boolean;
}) {
  const ref = useRef<HTMLSelectElement>(null);
  const [result, setResult] = useState(initial);
  const [localSelection, setLocalSelection] = useState(
    initial.selected ?? (defaultFirst ? (initial.items[0] ?? null) : null),
  );
  const selected = selection ? selection.value : localSelection;
  const setSelected = selection?.onChange ?? setLocalSelection;
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const kind = name === "resumeId" ? "resume" : "application";
  const noun = kind === "resume" ? "resumes" : "applications";
  const options =
    selected && !result.items.some(({ id }) => id === selected.id)
      ? [selected, ...result.items]
      : result.items;

  useEffect(() => {
    const form = ref.current?.form;
    if (!form || !clearOnReset) return;
    function clear(event: Event) {
      if (event.defaultPrevented) return;
      setSelected(null);
      setSearch("");
      setApplied("");
      setError(false);
      setResult(initial);
    }
    form.addEventListener("reset", clear);
    return () => form.removeEventListener("reset", clear);
  }, [clearOnReset, initial, setSelected]);
  async function load(page: number, query: string) {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      const next = await findWorkspaceOptions(viewer, {
        kind,
        page,
        search: query,
      });
      if (!next) return setError(true);
      setResult(next);
      setApplied(query);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-w-0">
      <label className="block text-sm font-medium text-foreground">
        {label}
        <select
          ref={ref}
          className="workspace-field mt-2 w-full"
          name={name}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? name + "-error" : undefined}
          value={selected?.id ?? ""}
          onChange={(event) =>
            setSelected(
              options.find(({ id }) => id === event.target.value) ?? null,
            )
          }
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {optionText(option)}
            </option>
          ))}
        </select>
      </label>
      {initial.hasNext && (
        <div className="mt-2 space-y-2 text-sm">
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              className="workspace-field min-w-0 flex-[1_1_9rem]"
              aria-label={"Search " + noun}
              placeholder={"Search " + noun}
              maxLength={120}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void load(1, search);
                }
              }}
            />
            <button
              className="workspace-secondary"
              type="button"
              disabled={busy}
              onClick={() => void load(1, search)}
            >
              Find
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="workspace-secondary"
              type="button"
              aria-label={"Previous " + noun}
              disabled={busy || result.page === 1}
              onClick={() => void load(result.page - 1, applied)}
            >
              Previous
            </button>
            <button
              className="workspace-secondary"
              type="button"
              aria-label={"Next " + noun}
              disabled={busy || !result.hasNext}
              onClick={() => void load(result.page + 1, applied)}
            >
              Next
            </button>
            <span role="status" className="text-muted-foreground">
              {busy
                ? "Loading…"
                : error
                  ? "Could not load choices. Try again."
                  : result.items.length
                    ? "Page " + result.page
                    : "No matches"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
