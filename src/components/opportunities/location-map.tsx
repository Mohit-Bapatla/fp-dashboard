"use client";

import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { groupLocations, locationGroup, states } from "./location-options";
import styles from "./location-map.module.css";

export default function LocationMap({
  locations,
  current,
  dismiss,
  apply,
}: {
  locations: string[];
  current: string;
  dismiss: () => void;
  apply: (location: string) => void;
}) {
  const [area, setArea] = useState(current ? locationGroup(current) : "");
  const [selected, setSelected] = useState(current);
  const [activeTile, setActiveTile] = useState("");
  const groups = useMemo(() => groupLocations(locations), [locations]);
  const firstTile = states.find(([code]) => groups.has(code))?.[0];
  const focusedTile =
    activeTile || (area && area !== "other" ? area : firstTile);
  const choices = area ? (groups.get(area) ?? []) : locations;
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
    const options = groups.get(code);
    setSelected(options?.length === 1 ? options[0] : "");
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
              Choose a location directly, or narrow the list using a state or
              the map.
            </p>
            <label>
              State or region
              <select
                value={area}
                onChange={(e) => choose(e.currentTarget.value)}
              >
                <option value="">All locations</option>
                {groups.has("other") && (
                  <option value="other">
                    International and other locations
                  </option>
                )}
                {states.map(([code, name]) =>
                  groups.has(code) ? (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ) : null,
                )}
              </select>
            </label>
            <label>
              Directory location
              <select
                ref={location}
                value={selected}
                onChange={(e) => setSelected(e.currentTarget.value)}
              >
                <option value="">Choose a location</option>
                {choices.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <p className={styles.note} aria-live="polite">
              {selected ||
                `${choices.length.toLocaleString("en-US")} locations. Choose a location to apply this filter.`}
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
                const count = groups.get(code)?.length ?? 0;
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
                            groups.has(id),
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
                    title={count ? name : `${name} · No location options`}
                    style={position}
                    aria-label={`${name} (${code}), ${count} ${count === 1 ? "location" : "locations"}`}
                    aria-pressed={area === code}
                    onClick={() => {
                      choose(code);
                      // State tiles narrow the same list. Keep the exact location control
                      // reachable after activating a tile on a short screen.
                      if ((groups.get(code)?.length ?? 0) > 1) {
                        location.current?.focus({ preventScroll: true });
                        location.current?.scrollIntoView({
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
              U.S. locations in the full directory.
              {states.some(([code]) => !groups.has(code))
                ? " Dashed states have no matching location label."
                : ""}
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
