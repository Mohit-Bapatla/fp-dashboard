"use client";
import { SlidersHorizontal } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { useHydrated } from "@/hooks/use-hydrated";

/** A small screen keeps search in reach. Active filters are never hidden on arrival. */
export function ApplicationFilters({
  active,
  children,
}: {
  active: number;
  children: ReactNode;
}) {
  const id = useId();
  const ready = useHydrated();
  const [expanded, setExpanded] = useState(active > 0);
  return (
    <>
      {ready && (
        <button
          type="button"
          className="workspace-secondary sm:hidden"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded((current) => !current)}
        >
          <SlidersHorizontal size={16} aria-hidden />
          {expanded ? "Hide filters" : "More filters"}
          {active ? " (" + active + " applied)" : ""}
        </button>
      )}
      <fieldset
        id={id}
        className={
          "workspace-application-options" +
          (ready && !expanded ? " is-closed" : "")
        }
      >
        <legend className="sr-only">
          Filter by status, partner and opportunity
        </legend>
        {children}
      </fieldset>
    </>
  );
}
