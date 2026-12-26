"use client";

import { useEffect, useId, useState } from "react";

import type { DirectoryFacet } from "@/lib/public/directory-facets";

type Props = {
  field: DirectoryFacet;
  options: readonly string[];
  name?: string;
  form?: string;
  className?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
};

// A native datalist retains keyboard entry and form submission if suggestions
// fail to load. The result list is bounded on both sides of the wire.
export function SearchableFacet({
  field,
  options,
  name = field,
  form,
  className,
  defaultValue,
  value,
  onChange,
}: Props) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<{
    field: DirectoryFacet;
    query: string;
    values: string[];
  }>();
  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ field, q: query });
        const response = await fetch("/api/opportunities/filters?" + params, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) return;
        const values: unknown = await response.json();
        if (
          !controller.signal.aborted &&
          Array.isArray(values) &&
          values.length <= 24 &&
          values.every((item) => typeof item === "string" && item.length <= 256)
        ) {
          setSuggestions({ field, query, values });
        }
      } catch {
        // Keep the initial options and manual entry available offline.
      }
    }, 220);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [field, query]);
  const choices =
    suggestions?.field === field && suggestions.query === query
      ? suggestions.values
      : options;
  return (
    <>
      <input
        type="text"
        autoComplete="off"
        list={listId}
        className={className}
        form={form}
        name={name}
        maxLength={256}
        placeholder="All · Type to search"
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onChange={(event) => {
          const next = event.currentTarget.value;
          setQuery(options.includes(next) ? "" : next.trim());
          onChange?.(next);
        }}
      />
      <datalist id={listId}>
        {choices.map((label) => (
          <option value={label} key={label} />
        ))}
      </datalist>
    </>
  );
}
