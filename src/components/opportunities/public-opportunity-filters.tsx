"use client";

import {
  ArrowRight,
  ChevronDown,
  Grid2x2,
  List,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  lazy,
  Suspense,
  type FormEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";

import {
  formatGradeLevelCode,
  gradeLevelCodes,
} from "@/lib/matching/grade-levels";
import type { DirectoryFacet } from "@/lib/public/directory-facets";
import type { PublicOpportunityFilterOptions } from "@/lib/public/opportunities";
import {
  type DirectoryFilters,
  type DirectoryScope,
  directoryHref,
  directoryParams,
  directoryPath,
  getDirectoryFilters,
  publicListingHref,
  studentOpportunityTypeOptions,
} from "@/lib/student/opportunity-filters";

import {
  PublicOpportunityFilterHistorySync,
  RestoreListingPosition,
} from "./public-opportunity-filter-history-sync";
import { SearchableFacet } from "./searchable-facet";
import { ComparisonProvider, ComparisonSlot } from "./compare";
import styles from "./directory.module.css";

const LocationMap = lazy(() => import("./location-map"));

type Choice = readonly [value: string, label: string];
type Field = {
  name: Exclude<keyof DirectoryFilters, "q" | "sort">;
  label: string;
  choices: readonly Choice[];
  searchable?: DirectoryFacet;
};

function filterFields(
  options: PublicOpportunityFilterOptions,
  showEligibility: boolean,
) {
  const values = (items: string[]): Choice[] =>
    items.map((item) => [item, item]);
  const fields: Field[] = [
    {
      name: "type",
      label: "Opportunity type",
      choices: studentOpportunityTypeOptions.map((type) => [
        type,
        type[0] + type.slice(1).toLowerCase(),
      ]),
    },
    { name: "location", label: "Location", choices: values(options.locations) },
    {
      name: "remoteType",
      label: "Format",
      choices: values(options.remoteTypes),
    },
    {
      name: "grade",
      label: "Grade / education level",
      choices: gradeLevelCodes.map((code) => [
        code,
        formatGradeLevelCode(code),
      ]),
    },
    {
      name: "deadline",
      label: "Deadline",
      choices: [
        ["30-days", "Next 30 days"],
        ["60-days", "Next 60 days"],
        ["90-days", "Next 90 days"],
        ["rolling", "Rolling applications"],
      ],
    },
    {
      name: "specialty",
      label: "Specialty",
      choices: values(options.specialties),
    },
    {
      name: "paidStatus",
      label: "Compensation",
      choices: values(options.paidStatuses),
    },
    {
      name: "applicationMethod",
      label: "Application method",
      choices: [
        ["EXTERNAL_PORTAL", "External application"],
        ["FP_INTERNAL", "Apply through FP"],
        ["FP_REFERRAL", "FP introduction"],
      ],
    },
    {
      name: "availabilityStatus",
      label: "Availability",
      choices: [
        ["OPEN", "Open"],
        ["OPENING_SOON", "Not yet open"],
        ["ROLLING", "Rolling"],
      ],
    },
  ];
  if (showEligibility)
    fields.splice(1, 0, {
      name: "eligibility",
      label: "My eligibility check",
      choices: [
        ["STRONG_MATCH", "Strong match"],
        ["POSSIBLE_MATCH", "Possible match"],
        ["NOT_ELIGIBLE", "May not qualify"],
      ],
    });
  for (const field of fields) {
    field.searchable = options.searchable?.find((name) => name === field.name);
  }
  return fields;
}

function FilterFields({
  fields,
  filters,
  form,
}: {
  fields: Field[];
  filters: DirectoryFilters;
  form?: string;
}) {
  return fields.map(({ name, label, choices, searchable }) => (
    <label key={name} className={styles.field}>
      <span>{label}</span>
      <span className={styles.select}>
        {searchable ? (
          <SearchableFacet
            field={searchable}
            options={choices.map(([value]) => value)}
            defaultValue={filters[name]}
            form={form}
          />
        ) : (
          <>
            <select defaultValue={filters[name]} name={name} form={form}>
              <option value="">All</option>
              {filters[name] &&
              !choices.some(([value]) => value === filters[name]) ? (
                <option value={filters[name]}>{filters[name]}</option>
              ) : null}
              {choices.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </>
        )}
      </span>
    </label>
  ));
}

function Sort({
  scope,
  filters,
  onChange,
  form,
}: {
  scope: DirectoryScope;
  filters: DirectoryFilters;
  onChange?: () => void;
  form?: string;
}) {
  const select = useRef<HTMLSelectElement>(null);
  // Keep the control mounted when sorting. The search form resets on
  // history changes, so its default option must follow the canonical URL.
  useLayoutEffect(() => {
    if (!form || !select.current) return;
    for (const option of select.current.options) {
      option.defaultSelected = option.value === filters.sort;
    }
  }, [form, filters.sort]);
  return (
    <label className={styles.sort}>
      <span>Sort by</span>
      <span className={styles.select}>
        <select
          name="sort"
          ref={select}
          defaultValue={filters.sort}
          onChange={onChange}
          form={form}
        >
          {filters.q ? <option value="relevance">Relevance</option> : null}
          {scope === "student" ? (
            <option value="recent">Newest</option>
          ) : (
            <option value="newest">Newest</option>
          )}
          <option value="deadline">
            {form ? "Deadline" : "Earliest deadline"}
          </option>
          {scope === "student" ? (
            <option value="best-fit">Best fit</option>
          ) : (
            <option value="recently-verified">
              {form ? "Last verified" : "Recently verified"}
            </option>
          )}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </span>
    </label>
  );
}

type DirectoryProps = {
  children: ReactNode;
  filters: DirectoryFilters;
  options: PublicOpportunityFilterOptions;
  resultCount: number;
  page?: number;
  visibleIds: string[];
  scope: DirectoryScope;
  showEligibility: boolean;
};

const searchFormId = "opportunity-search";
const searchPlaceholder = "Title, organization or keyword";

function FilterSheet({
  close,
  submit,
  fields,
  filters,
  scope,
  reset,
  query,
}: {
  close: () => void;
  submit: (event: FormEvent<HTMLFormElement>) => void;
  fields: Field[];
  filters: DirectoryFilters;
  scope: DirectoryScope;
  reset: () => void;
  query: string;
}) {
  const scrollBody = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const sheet = dialog.current;
    sheet?.showModal();
    const body = scrollBody.current;
    if (!body) return () => sheet?.close();
    function markOverflow() {
      if (body)
        body.toggleAttribute(
          "data-more",
          body.scrollHeight - body.clientHeight - body.scrollTop > 8,
        );
    }
    const observer = new ResizeObserver(markOverflow);
    observer.observe(body);
    body.addEventListener("scroll", markOverflow, { passive: true });
    markOverflow();
    return () => {
      observer.disconnect();
      body.removeEventListener("scroll", markOverflow);
      sheet?.close();
    };
  }, []);
  function dismiss() {
    dialog.current?.close();
    close();
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="filter-sheet-title"
      className={styles.sheet}
      onCancel={dismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <form
        action={directoryPath(scope)}
        method="get"
        onSubmit={(event) => {
          dismiss();
          submit(event);
        }}
      >
        <div className={styles.sheetHeader}>
          <div>
            <h2 id="filter-sheet-title">Search and filters</h2>
            <span className={styles.more} aria-hidden>
              Scroll for more filters <ChevronDown size={14} />
            </span>
          </div>
          <button type="button" aria-label="Close filters" onClick={dismiss}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div ref={scrollBody} className={styles.sheetBody}>
          <label className={styles.field}>
            Search opportunities
            <input
              name="q"
              type="search"
              enterKeyHint="search"
              maxLength={120}
              placeholder={searchPlaceholder}
              defaultValue={query}
            />
          </label>
          <Sort scope={scope} filters={filters} />
          <FilterFields fields={fields} filters={filters} />
        </div>
        <div className={styles.actions}>
          <button
            onClick={() => {
              dismiss();
              reset();
            }}
            type="button"
          >
            Reset filters
          </button>
          <button className={styles.primary} type="submit">
            Apply filters <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </form>
    </dialog>
  );
}

// The choice is tab-local. Only the layout is stored, never queries or profile
// information. The server and first hydrated render both start with the list.
const layoutKey = "fp.directory.layout";
const subscribe = () => () => {};
function readLayout() {
  try {
    return window.sessionStorage.getItem(layoutKey) !== "grid";
  } catch {
    return true;
  }
}

function useDirectoryLayout() {
  const stored = useSyncExternalStore(subscribe, readLayout, () => true);
  const [selection, setSelection] = useState<boolean | null>(null);
  function select(list: boolean) {
    setSelection(list);
    try {
      window.sessionStorage.setItem(layoutKey, list ? "list" : "grid");
    } catch {
      // The local toggle still works if storage is unavailable.
    }
  }
  return [selection ?? stored, select] as const;
}

// Hash-only history updates do not always dispatch a browser event. Read
// again after Next has committed a search or replaced the current page.
function PublicListingReturn({
  visibleIds,
  pending,
  filters,
  page,
}: {
  filters: DirectoryFilters;
  page: number;
  visibleIds: string[];
  pending: boolean;
}) {
  const [hash, setHash] = useState("");
  useEffect(() => {
    const sync = () => setHash(window.location.hash.slice(1));
    const frame = requestAnimationFrame(sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, [visibleIds, pending]);

  // The catalog can move a result while someone is reading. Keep the
  // filters, retain no title and only check availability on a deliberate visit.
  if (!hash.startsWith("listing-")) return null;
  const id = hash.slice("listing-".length);
  const moved =
    /^[a-zA-Z0-9_-]{1,128}$/.test(id) &&
    !["guides", "collection"].includes(id) &&
    !visibleIds.some((item) => item === id || "title-" + item === id);

  return (
    <>
      <RestoreListingPosition
        key={hash}
        fallbackFor={moved ? hash : undefined}
      />
      {moved && (
        <div className={styles.returnNote} id="directory-return-notice">
          <p id="directory-return-text">This listing isn’t on this page.</p>
          <Link
            href={publicListingHref(
              "/opportunities/" + id,
              directoryParams(filters, page, "public"),
            )}
            aria-describedby="directory-return-text"
            prefetch={false}
            data-reopen=""
          >
            Check listing <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      )}
    </>
  );
}

export function OpportunityDirectory({
  children,
  filters,
  options,
  resultCount,
  page = 1,
  visibleIds,
  scope,
  showEligibility,
}: DirectoryProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [list, setList] = useDirectoryLayout();
  const [mapOpen, setMapOpen] = useState(false);
  const [sheetQuery, setSheetQuery] = useState<string | null>(null);
  const toolbar = useRef<HTMLFormElement>(null);
  const queryInput = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const mapTrigger = useRef<HTMLButtonElement>(null);
  const fields = filterFields(options, showEligibility);
  const active = fields.filter((field) => filters[field.name]);
  const chips = active.map((field) => ({
    name: field.name as keyof DirectoryFilters,
    label: field.label,
    value:
      field.choices.find(([key]) => key === filters[field.name])?.[1] ??
      filters[field.name],
  }));
  if (filters.q)
    chips.unshift({ name: "q", label: "Search", value: filters.q });
  const path = directoryPath(scope);
  const key = directoryParams(filters, 1, scope).toString();

  function navigate(href: string) {
    setSheetQuery(null);
    // Keep a visible search bar still. From deep in the results, bring the
    // first match back into view without a document navigation.
    const results = document.getElementById("directory-results");
    if (
      results &&
      toolbar.current &&
      results.getBoundingClientRect().top <
        toolbar.current.getBoundingClientRect().bottom
    ) {
      results.scrollIntoView({ block: "start", behavior: "instant" });
    }
    startTransition(() => router.push(href, { scroll: false }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitData(new FormData(event.currentTarget));
  }

  function closeMap() {
    setMapOpen(false);
    mapTrigger.current?.focus({ preventScroll: true });
  }

  function submitData(data: FormData) {
    const values: Record<string, string> = {};
    data.forEach((value, name) => {
      if (typeof value === "string") values[name] = value;
    });
    if (!filters.q && values.q && values.sort === "recent")
      values.sort = "relevance";
    const next = getDirectoryFilters(values, options, scope);
    navigate(directoryHref(path, directoryParams(next, 1, scope)));
  }

  function reset() {
    toolbar.current?.reset();
    if (sheetQuery === null) queryInput.current?.focus({ preventScroll: true });
    navigate(path);
  }

  return (
    <ComparisonProvider visibleIds={visibleIds}>
      <div
        className={`fp-studio ${styles.directory}`}
        data-scope={scope}
        data-view={list ? "list" : "grid"}
      >
        <form
          action={path}
          method="get"
          id={searchFormId}
          ref={toolbar}
          role="search"
          className={styles.toolbar}
          onSubmit={submit}
        >
          <PublicOpportunityFilterHistorySync stateKey={key} />
          <div className={styles.search}>
            <label className="sr-only" htmlFor="directory-query">
              Search opportunities
            </label>
            <Search size={19} aria-hidden="true" />
            <div className={styles.query}>
              <input
                id="directory-query"
                name="q"
                type="search"
                enterKeyHint="search"
                maxLength={120}
                placeholder="Search"
                defaultValue={filters.q}
                ref={queryInput}
                aria-describedby="opportunity-search-help"
              />
              <span aria-hidden="true">{searchPlaceholder}</span>
            </div>
            <span className="sr-only" id="opportunity-search-help">
              Search by title, host organization, or keyword.
            </span>
            <button
              className={styles.primary}
              type="submit"
              aria-label="Search"
            >
              <span>Search</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
          <noscript>
            <a href="#directory-filters">Filters</a>
          </noscript>
          {scope === "public" && options.locations.length > 0 && (
            <button
              ref={mapTrigger}
              type="button"
              className={styles.mapButton}
              aria-haspopup="dialog"
              aria-label="Location map"
              onClick={() => setMapOpen(true)}
            >
              <MapIcon size={19} aria-hidden />
              <span>Map</span>
            </button>
          )}
          <button
            type="button"
            ref={trigger}
            className={styles.openSheet}
            aria-haspopup="dialog"
            onClick={() =>
              setSheetQuery(queryInput.current?.value ?? filters.q)
            }
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
            Filters{active.length > 0 ? ` (${active.length})` : ""}
          </button>
        </form>

        {mapOpen && (
          <Suspense
            fallback={
              <p className={styles.mapLoading} role="status">
                Opening location map…
              </p>
            }
          >
            <LocationMap
              current={filters.location}
              locations={options.locations}
              searchable={options.searchable?.includes("location")}
              dismiss={closeMap}
              apply={(location) => {
                if (!toolbar.current) return;
                const data = new FormData(toolbar.current);
                data.set("location", location);
                closeMap();
                submitData(data);
              }}
            />
          </Suspense>
        )}

        <aside
          className={styles.sidebar}
          id="directory-filters"
          aria-label="Opportunity filters"
        >
          <div className={styles.filterTitle}>
            <h2>
              <SlidersHorizontal size={18} aria-hidden="true" /> Filters
            </h2>
            {resultCount > 0 && (chips.length > 0 || key) ? (
              <>
                <button type="button" onClick={reset}>
                  Reset filters
                </button>
                <noscript>
                  <a href={path}>Reset filters</a>
                </noscript>
              </>
            ) : null}
          </div>
          <div className={styles.fields} key={key}>
            <FilterFields
              fields={fields}
              filters={filters}
              form={searchFormId}
            />
          </div>
          <div className={styles.actions}>
            <button
              form={searchFormId}
              type="submit"
              className={styles.primary}
            >
              Apply filters <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </aside>

        {sheetQuery !== null ? (
          <FilterSheet
            fields={fields}
            filters={filters}
            scope={scope}
            query={sheetQuery}
            close={() => {
              setSheetQuery(null);
              trigger.current?.focus({ preventScroll: true });
            }}
            submit={submit}
            reset={reset}
          />
        ) : null}

        <section
          aria-labelledby="directory-results-heading"
          className={styles.results}
          id="directory-results"
        >
          {scope === "public" ? (
            <PublicListingReturn
              visibleIds={visibleIds}
              pending={pending}
              filters={filters}
              page={page}
            />
          ) : (
            <RestoreListingPosition />
          )}
          <div className={styles.heading}>
            <h2
              id="directory-results-heading"
              aria-label={`${resultCount} ${resultCount === 1 ? "verified opportunity" : "verified opportunities"}`}
            >
              {resultCount.toLocaleString("en-US")}{" "}
              {resultCount === 1
                ? "verified opportunity"
                : "verified opportunities"}
            </h2>
            {resultCount > 0 ? (
              <>
                <Sort
                  scope={scope}
                  filters={filters}
                  form={searchFormId}
                  onChange={() => toolbar.current?.requestSubmit()}
                />
                <div
                  className={styles.views}
                  role="group"
                  aria-label="Result layout"
                >
                  <button
                    type="button"
                    title="List view"
                    aria-label="List view"
                    aria-pressed={list}
                    onClick={() => setList(true)}
                  >
                    <List size={19} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    title="Grid view"
                    aria-label="Grid view"
                    aria-pressed={!list}
                    onClick={() => setList(false)}
                  >
                    <Grid2x2 size={17} aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : (
              <input
                type="hidden"
                name="sort"
                form={searchFormId}
                value={filters.sort}
              />
            )}
          </div>
          <p className={styles.status} role="status" data-pending={pending}>
            {pending
              ? "Updating opportunities…"
              : `${resultCount} ${resultCount === 1 ? "opportunity" : "opportunities"} found.`}
          </p>
          {chips.length ? (
            <div className={styles.chips}>
              {chips.map(({ name, label, value }) => {
                const next = directoryParams(filters, 1, scope);
                next.delete(name);
                return (
                  <button
                    key={name}
                    type="button"
                    aria-label={`Remove ${label} filter, ${value}`}
                    onClick={() => {
                      queryInput.current?.focus({ preventScroll: true });
                      navigate(directoryHref(path, next));
                    }}
                  >
                    <span>{value}</span> <X size={14} aria-hidden="true" />
                  </button>
                );
              })}
              {chips.length > 1 && resultCount > 0 && (
                <button type="button" className={styles.clear} onClick={reset}>
                  Clear all
                </button>
              )}
            </div>
          ) : null}
          <div aria-busy={pending} className={styles.content}>
            <ComparisonSlot />
            {children}
          </div>
        </section>
      </div>
    </ComparisonProvider>
  );
}
