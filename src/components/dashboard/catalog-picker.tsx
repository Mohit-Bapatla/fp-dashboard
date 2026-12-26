"use client";

import { useId, useRef, useState } from "react";
import type { ChoicePage, ChoiceCursor } from "@/lib/dashboard/catalog-choices";
import { dashboardSearchLimit } from "@/lib/dashboard/search";

type PickerProps = {
  initial: ChoicePage;
  searchAction: (
    query: string,
    page: number,
    cursor?: ChoiceCursor,
  ) => Promise<ChoicePage>;
  label: string;
  emptyLabel: string;
  name: "organizationId" | "opportunityId";
  required?: boolean;
  id?: string;
  error?: string;
};

// Preserve the native form control and its selected ID as the user explores
// more options. Explicit searches avoid a server action on every keystroke.
export function CatalogPicker({
  initial,
  searchAction,
  label,
  emptyLabel,
  name,
  required,
  id,
  error,
}: PickerProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const [selected, setSelected] = useState(initial.selected);
  const [results, setResults] = useState(initial);
  const [query, setQuery] = useState(initial.query);
  const [expanded, setExpanded] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const select = useRef<HTMLSelectElement>(null);
  const pinned =
    selected && !results.items.some((row) => row.id === selected.id);
  const items = pinned ? [selected, ...results.items] : results.items;
  const count = results.items.length;
  const summary =
    !results.hasNext && results.page === 1
      ? `${count} ${count === 1 ? "match" : "matches"}.`
      : `Page ${results.page}.`;

  async function find(
    term: string,
    page: number,
    direction?: ChoiceCursor["direction"],
  ) {
    if (pending) return;
    setPending(true);
    setFailed(false);
    try {
      // Use the page boundary, never a selection pinned above the page.
      const edge =
        direction === "next" ? results.items.at(-1) : results.items[0];
      const next = await searchAction(
        term,
        page,
        direction && results.byTitle && edge && page > 1
          ? { id: edge.id, direction }
          : undefined,
      );

      setResults(next);
      setQuery(next.query);
      if (next.items.length) select.current?.focus();
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <fieldset className="min-w-0 text-sm font-medium text-foreground">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <label htmlFor={selectId}>
          {label}
          {required && (
            <span aria-hidden="true" className="text-primary">
              {" "}
              *
            </span>
          )}
        </label>
        {initial.hasNext && (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={selectId + "-lookup"}
            className="text-right text-xs font-semibold text-primary underline underline-offset-4"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Hide search" : "Search all"}
            <span className="sr-only"> for {label}</span>
          </button>
        )}
      </div>
      {initial.hasNext && (
        <div
          hidden={!expanded}
          id={selectId + "-lookup"}
          className="mt-2 space-y-2"
        >
          <input
            type="search"
            className="workspace-field"
            aria-label={"Find " + label}
            placeholder={
              name === "opportunityId" ? "Title or host" : "Organization name"
            }
            value={query}
            maxLength={dashboardSearchLimit}
            disabled={pending}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                void find(query, 1);
              }
            }}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              className="workspace-secondary disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => void find(query, 1)}
            >
              Search
            </button>
            <button
              type="button"
              disabled={pending || results.page <= 1}
              className="workspace-secondary disabled:cursor-not-allowed disabled:opacity-60"
              aria-label={"Previous " + label + " choices"}
              onClick={() =>
                void find(results.query, results.page - 1, "previous")
              }
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pending || !results.hasNext}
              className="workspace-secondary disabled:cursor-not-allowed disabled:opacity-60"
              aria-label={"Next " + label + " choices"}
              onClick={() => void find(results.query, results.page + 1, "next")}
            >
              Next
            </button>
          </div>
          <p className="text-xs text-muted-foreground" role="status">
            {pending
              ? "Searching…"
              : failed
                ? "Search failed. Try again."
                : results.items.length === 0
                  ? "No matches. Try another search."
                  : `${summary} ${pinned ? "Your previous choice stays selected until you change it." : "Choose from the list below."}`}
          </p>
        </div>
      )}
      <select
        id={selectId}
        name={name}
        required={required}
        ref={select}
        className="workspace-field mt-2"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? selectId + "-error" : undefined}
        value={selected?.id ?? ""}
        onChange={(event) =>
          setSelected(
            items.find((item) => item.id === event.target.value) ?? null,
          )
        }
      >
        <option value="">{emptyLabel}</option>
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={selectId + "-error"} className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}
