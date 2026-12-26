import { Search, SlidersHorizontal, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { SaveHeart } from "@/components/opportunities/save-heart";
import type { DiscoverListing } from "../listing";
import {
  emptyFilters,
  fieldLabels,
  fields,
  filterChoices,
  filterListings,
  type Field,
  type Filters,
} from "./filters";
import { DeckDialog } from "./dialog";
import styles from "./deck.module.css";

type Options = ReturnType<typeof filterChoices>;

function SelectField({
  field,
  value,
  options,
  update,
  compact = false,
}: {
  field: Field;
  value: string;
  options: Options;
  update: (value: string) => void;
  compact?: boolean;
}) {
  return (
    <label className={styles.field}>
      <span className={compact ? styles.quickLabel : undefined}>
        {fieldLabels[field]}
      </span>
      <select
        name={field}
        aria-label={fieldLabels[field]}
        value={value}
        onChange={(event) => update(event.currentTarget.value)}
      >
        {field !== "sort" && (
          <option value="">
            {field === "type"
              ? "All types"
              : field === "deadline"
                ? "Any deadline"
                : "Any"}
          </option>
        )}
        {options[field].map(([option, label]) => (
          <option key={option} value={option}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}

function FiltersDialog({
  filters,
  options,
  apply,
  dismiss,
  rows,
  asOf,
}: {
  filters: Filters;
  options: Options;
  apply: (filters: Filters) => void;
  dismiss: () => void;
  rows: DiscoverListing[];
  asOf: number;
}) {
  const [draft, setDraft] = useState(filters);
  const id = useId();
  const count = filterListings(rows, draft, asOf).length;
  return (
    <DeckDialog
      title="All filters"
      dismiss={dismiss}
      actions={
        <>
          <button
            className={styles.link}
            type="button"
            onClick={() => setDraft(emptyFilters)}
          >
            Reset filters
          </button>
          <button className={styles.primary} type="submit" form={id}>
            Show {count} {count === 1 ? "match" : "matches"}
          </button>
        </>
      }
    >
      <form
        className={styles.filterForm}
        id={id}
        onSubmit={(event) => {
          event.preventDefault();
          dismiss();
          apply({ ...draft, q: draft.q.trim() });
        }}
      >
        <label className={styles.field}>
          <span>Keyword</span>
          <input
            type="search"
            name="q"
            placeholder="Search by title, host or keyword"
            maxLength={120}
            value={draft.q}
            onChange={(event) => setDraft({ ...draft, q: event.target.value })}
          />
        </label>
        {fields.map((field) =>
          options[field].length ? (
            <SelectField
              key={field}
              field={field}
              value={draft[field]}
              options={options}
              update={(value) => setDraft({ ...draft, [field]: value })}
            />
          ) : null,
        )}
      </form>
      <p className={styles.finePrint}>
        Matches compare your profile with published requirements. The host makes
        the final eligibility decision.
      </p>
    </DeckDialog>
  );
}

export function DeckControls({
  filters,
  options,
  rows,
  asOf,
  apply,
  pending,
  visitSaved,
}: {
  filters: Filters;
  options: Options;
  rows: DiscoverListing[];
  asOf: number;
  apply: (filters: Filters) => void;
  pending: number;
  visitSaved: (event: { preventDefault: () => void }) => void;
}) {
  const search = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Filters | null>(null);
  const active = (["q", ...fields] as const).filter(
    (key) => filters[key] !== emptyFilters[key],
  );
  function withSearch() {
    return { ...filters, q: search.current?.value.trim() ?? filters.q };
  }

  return (
    <header className={styles.controls}>
      <Image
        className={styles.file}
        src="/model/guide/cardfile-sm.webp"
        width={440}
        height={291}
        alt=""
        unoptimized
      />
      <div className={styles.heading}>
        <h1>Discover</h1>
        <Link
          href="/dashboard/student/saved"
          className={styles.link}
          prefetch={false}
          aria-busy={pending > 0}
          onNavigate={visitSaved}
        >
          <SaveHeart size={18} />
          Saved
        </Link>
      </div>
      <p className={styles.intro}>
        Swipe right to save a listing or left to skip it. You can also use the
        buttons below the card.
      </p>
      <form
        className={styles.quick}
        role="search"
        aria-label="Filter Discover"
        onSubmit={(event) => {
          event.preventDefault();
          apply(withSearch());
        }}
      >
        <div className={styles.search}>
          <input
            type="search"
            name="q"
            maxLength={120}
            ref={search}
            key={filters.q}
            defaultValue={filters.q}
            aria-label="Search opportunities"
            placeholder="Search by title or host"
          />
          <button type="submit" aria-label="Search">
            <Search size={19} aria-hidden />
          </button>
        </div>
        {(["type", "deadline"] as const).map((field) => (
          <SelectField
            key={field}
            field={field}
            value={filters[field]}
            options={options}
            update={(value) => apply({ ...withSearch(), [field]: value })}
            compact
          />
        ))}
        <button
          className={styles.secondary}
          type="button"
          aria-haspopup="dialog"
          onClick={() => setDraft(withSearch())}
        >
          <SlidersHorizontal size={17} aria-hidden />
          All filters{active.length ? ` (${active.length})` : ""}
        </button>
      </form>
      {active.length > 0 && (
        <div
          className={styles.applied}
          role="group"
          aria-label="Applied filters"
        >
          {active.map((key) => {
            const label =
              key === "q"
                ? filters.q
                : options[key].find(([value]) => value === filters[key])?.[1];
            return (
              <button
                type="button"
                key={key}
                onClick={() => apply({ ...filters, [key]: emptyFilters[key] })}
                aria-label={`Remove ${label}`}
              >
                <span>{label}</span>
                <X size={15} aria-hidden />
              </button>
            );
          })}
          {active.length > 1 && (
            <button
              className={styles.link}
              type="button"
              onClick={() => apply(emptyFilters)}
            >
              Clear all
            </button>
          )}
        </div>
      )}
      {draft && (
        <FiltersDialog
          filters={draft}
          options={options}
          rows={rows}
          asOf={asOf}
          dismiss={() => setDraft(null)}
          apply={apply}
        />
      )}
    </header>
  );
}
