"use client";

import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { groupLocations, locationGroup, states } from "./location-options";
import { useLocationSearch } from "./location-search";
import styles from "./location-map.module.css";

export default function LocationMap({
  locations,
  searchable = false,
  current,
  dismiss,
  apply,
}: {
  locations: string[];
  searchable?: boolean;
  current: string;
  dismiss: () => void;
  apply: (location: string) => void;
}) {
  const [area, setArea] = useState(current ? locationGroup(current) : "");
  const [selection, setSelected] = useState<string | null>(current);
  const [term, setTerm] = useState("");
  const { page, counts, loading, failed, retry } = useLocationSearch(
    searchable,
    area,
    term,
  );
  const [activeTile, setActiveTile] = useState("");
  const groups = useMemo(() => groupLocations(locations), [locations]);
  function countFor(code: string) {
    return counts
      ? (counts[code] ?? 0)
      : searchable
        ? 0
        : (groups.get(code)?.length ?? 0);
  }
  const firstTile = states.find(([code]) => countFor(code))?.[0];
  const focusedTile = countFor(activeTile)
    ? activeTile
    : area && area !== "other" && countFor(area)
      ? area
      : firstTile;
  const choices = searchable
    ? (page?.locations ?? [])
    : area
      ? (groups.get(area) ?? [])
      : locations;
  const total = page?.total ?? choices.length;
  const selected = selection ?? (area && total === 1 ? choices[0] : "");
  const search = useRef<HTMLInputElement>(null);
  const location = useRef<HTMLSelectElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  function choose(code: string) {
    setArea(code);
    setActiveTile(code === "other" ? "" : code);
    setTerm("");
    setSelected(null);
  }

  return (
    <dialog
      className={styles.map}
      ref={dialog}
      aria-labelledby="map-title"
      onCancel={dismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div>
        <header>
          <h2 id="map-title">Browse by location</h2>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close location map"
          >
            <X size={20} aria-hidden />
          </button>
        </header>
        <div className={styles.body}>
          <section aria-label="Location choices" className={styles.picker}>
            <p>
              {searchable
                ? "Choose a location or search within a state or region."
                : "Choose a location directly, or narrow the list using a state or the map."}
            </p>
            <label>
              State or region
              <select
                value={area}
                onChange={(e) => choose(e.currentTarget.value)}
              >
                <option value="">All locations</option>
                {(countFor("other") > 0 || area === "other") && (
                  <option value="other">
                    International and other locations
                  </option>
                )}
                {states.map(([code, name]) =>
                  countFor(code) || area === code ? (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ) : null,
                )}
              </select>
            </label>
            {searchable && (
              <label>
                Search locations
                <input
                  type="search"
                  ref={search}
                  maxLength={256}
                  value={term}
                  placeholder="City or region"
                  autoComplete="off"
                  onChange={(e) => {
                    setTerm(e.currentTarget.value);
                    setSelected("");
                  }}
                />
              </label>
            )}
            <label>
              Directory location
              <select
                ref={location}
                value={selected}
                onChange={(e) => setSelected(e.currentTarget.value)}
              >
                <option value="">
                  {loading ? "Loading…" : "Choose a location"}
                </option>
                {selected && !choices.includes(selected) && (
                  <option value={selected}>{selected}</option>
                )}
                {choices.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <p className={styles.note} aria-live="polite">
              {failed ? (
                <>
                  Couldn’t load locations. Close the map and search under
                  Filters, or{" "}
                  <button type="button" onClick={retry}>
                    retry
                  </button>
                  .
                </>
              ) : loading ? (
                "Loading locations…"
              ) : (
                selected ||
                (total === 0
                  ? "No matching locations. Try a different search."
                  : total > choices.length
                    ? `Showing ${choices.length} of ${total.toLocaleString("en-US")} locations. Type to narrow the list.`
                    : `${total.toLocaleString("en-US")} ${total === 1 ? "location" : "locations"}. Choose a location to apply this filter.`)
              )}
            </p>
            <Link
              href="/explore#locations"
              prefetch={false}
              className={styles.index}
            >
              Browse state collections <ArrowRight size={15} aria-hidden />
            </Link>
          </section>
          <div>
            <div
              className={styles.tiles}
              aria-label="U.S. states and Washington, DC"
              role="group"
            >
              {states.map(([code, name, column, row]) => {
                const count = countFor(code);
                const position = { gridColumn: column, gridRow: row };
                return (
                  <button
                    type="button"
                    key={code}
                    disabled={!count}
                    tabIndex={focusedTile === code ? 0 : -1}
                    data-tile={code}
                    onKeyDown={(event) => {
                      if (
                        event.altKey ||
                        event.ctrlKey ||
                        event.metaKey ||
                        event.shiftKey
                      )
                        return;
                      const [dx, dy] =
                        event.key === "ArrowRight"
                          ? [1, 0]
                          : event.key === "ArrowLeft"
                            ? [-1, 0]
                            : event.key === "ArrowUp"
                              ? [0, -1]
                              : event.key === "ArrowDown"
                                ? [0, 1]
                                : [0, 0];
                      if (!dx && !dy) return;
                      event.preventDefault();
                      for (let step = 1; step < 12; step++) {
                        const match = states.find(
                          ([id, , x, y]) =>
                            x === column + step * dx &&
                            y === row + step * dy &&
                            countFor(id),
                        );
                        if (match) {
                          setActiveTile(match[0]);
                          dialog.current
                            ?.querySelector<HTMLButtonElement>(
                              `[data-tile="${match[0]}"]`,
                            )
                            ?.focus();
                          break;
                        }
                      }
                    }}
                    title={
                      count || (searchable && !counts)
                        ? name
                        : `${name} · No location options`
                    }
                    style={position}
                    aria-label={
                      searchable && !counts
                        ? name
                        : `${name} (${code}), ${count} ${count === 1 ? "location" : "locations"}`
                    }
                    aria-pressed={area === code}
                    onClick={() => {
                      choose(code);
                      // State tiles narrow the same list. Keep the exact location control
                      // reachable after activating a tile on a short screen.
                      if (count > 1) {
                        const target =
                          count > 64 ? search.current : location.current;
                        target?.focus({ preventScroll: true });
                        target?.scrollIntoView({
                          block: "nearest",
                          behavior: "instant",
                        });
                      }
                    }}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
            <p className={styles.legend}>
              {searchable && !counts ? (
                failed ? (
                  "State counts unavailable."
                ) : (
                  "Loading state counts…"
                )
              ) : (
                <>
                  U.S. locations in the full directory.
                  {states.some(([code]) => !countFor(code))
                    ? " Dashed states have no matching location label."
                    : ""}
                </>
              )}
            </p>
          </div>
        </div>
        <footer>
          {current ? (
            <button type="button" onClick={() => apply("")}>
              Clear location
            </button>
          ) : (
            <button type="button" onClick={dismiss}>
              Cancel
            </button>
          )}
          <button
            type="button"
            className="fp-button"
            disabled={!selected}
            onClick={() => apply(selected)}
          >
            Apply location <ArrowRight size={17} aria-hidden />
          </button>
        </footer>
      </div>
    </dialog>
  );
}
