"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  RotateCcw,
  SearchX,
  Undo2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { SaveHeart } from "@/components/opportunities/save-heart";
import type { DiscoverListing } from "./listing";
import { ListingDialog, OpportunityCard } from "./discover/card";
import { DeckControls } from "./discover/controls";
import {
  emptyFilters,
  filterChoices,
  filterListings,
  filterQuery,
  readFilters,
  type Filters,
} from "./discover/filters";
import { type Decision, useSwipe } from "./discover/gestures";
import { listingHref, useDiscoverLocation } from "./discover/navigation";
import { useSavedListings, type SaveAction } from "./discover/saves";
import styles from "./discover/deck.module.css";

type Turn = {
  item: DiscoverListing;
  nextId?: string;
  action: Decision;
  added: boolean;
};

type SwipeDeckProps = {
  rows: DiscoverListing[];
  initial: string[];
  initialQuery: string;
  asOf: number;
  persistAction: SaveAction;
};

export function SwipeDeck({
  rows,
  initial,
  initialQuery,
  asOf,
  persistAction,
}: SwipeDeckProps) {
  const {
    cardId,
    complete,
    hash,
    filterKey,
    navigateDeck,
    openDetails,
    closeDetails,
    flush,
  } = useDiscoverLocation(initialQuery);
  const choices = useMemo(() => filterChoices(rows), [rows]);
  const filters = useMemo(
    () => readFilters(new URLSearchParams(filterKey), choices),
    [filterKey, choices],
  );
  const matches = useMemo(
    () => filterListings(rows, filters, asOf),
    [rows, filters, asOf],
  );
  const index = complete
    ? matches.length
    : Math.max(
        0,
        matches.findIndex((item) => item.id === cardId),
      );
  const item = matches[index];
  const next = matches[index + 1];
  const expanded = item && hash === "listing-" + encodeURIComponent(item.id);
  const {
    saved,
    save,
    failures,
    pending,
    visitSaved,
    isPending,
    confirmedIds,
    receipt,
    clearReceipt,
  } = useSavedListings(initial, persistAction);
  const alreadySaved = item && saved.has(item.id);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [leaving, setLeaving] = useState<(Turn & { offset: number }) | null>(
    null,
  );
  const [announcement, announce] = useState("");
  const last = turns.at(-1);
  const canUndo =
    last &&
    last.nextId === item?.id &&
    matches.some((row) => row.id === last.item.id);
  const addedToSaved = Boolean(
    canUndo &&
    last?.added &&
    confirmedIds.has(last.item.id) &&
    !failures.has(last.item.id),
  );
  const deck = useRef<HTMLDivElement>(null);
  const surface = useSwipe(expanded ? undefined : item?.id, turn);
  const hasFilters = filterQuery(filters).size > 0;

  function turn(action: Decision, offset = 0) {
    if (!item || expanded) return;
    const added = action === "save" && !alreadySaved;
    const step = { item, nextId: next?.id, action, added };
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLeaving({ ...step, offset });
    }
    if (!next) deck.current?.focus({ preventScroll: true });
    setTurns((history) => [...history, step]);
    navigateDeck(filters, "card", next?.id);
    if (added) save(item.id, true);
    const actionLabel =
      action === "skip"
        ? alreadySaved
          ? "Skipped and kept in Saved"
          : "Skipped"
        : added
          ? "Save requested"
          : "Kept in Saved";
    announce(`${actionLabel}. ${item.title}.`);
  }

  function undo() {
    if (!last || !canUndo || expanded) return;
    if (turns.length === 1 || !item) {
      deck.current?.focus({ preventScroll: true });
    }
    setLeaving(null);
    setTurns((history) => history.slice(0, -1));
    navigateDeck(filters, "card", last.item.id);
    if (last.added) save(last.item.id, false);
    announce(`Undid ${last.action}. ${last.item.title}.`);
  }

  function apply(nextFilters: Filters) {
    if (
      filterQuery(nextFilters).toString() === filterQuery(filters).toString()
    ) {
      return;
    }
    setTurns([]);
    setLeaving(null);
    navigateDeck(nextFilters, "filter");
    announce("Filters updated.");
  }

  function restart() {
    deck.current?.focus({ preventScroll: true });
    setTurns([]);
    setLeaving(null);
    navigateDeck(filters, "restart");
    announce("Deck restarted. Saved opportunities stay saved.");
  }

  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.isComposing ||
      !(event.target instanceof Element) ||
      event.target.closest("input, select, textarea, [contenteditable]") ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      expanded ||
      document.querySelector("dialog[open]") ||
      !deck.current?.contains(event.target)
    ) {
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      if (!item) return;
      event.preventDefault();
      turn(event.key === "ArrowRight" ? "save" : "skip");
    } else if (event.key.toLowerCase() === "z" && canUndo) {
      event.preventDefault();
      undo();
    }
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => shortcut(event);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className={`fp-studio ${styles.discover}`}
      onClickCapture={(event) => {
        if (event.target instanceof Element && event.target.closest("a"))
          flush();
      }}
    >
      <div className={styles.layout}>
        <DeckControls
          filters={filters}
          options={choices}
          rows={rows}
          asOf={asOf}
          apply={apply}
          pending={pending}
          visitSaved={visitSaved}
        />
        <div
          className={styles.deck}
          role="group"
          tabIndex={0}
          aria-label="Opportunity deck"
          aria-describedby="discover-hint"
          ref={deck}
        >
          {matches.length > 0 && (
            <div className={styles.meter}>
              <span>
                {item
                  ? `Card ${index + 1} of ${matches.length}`
                  : matches.length
                    ? `${matches.length} reviewed`
                    : "No matches"}
              </span>
              <progress
                value={index}
                max={matches.length || 1}
                aria-label="Reviewed opportunities"
              />
              <button
                className={styles.link}
                type="button"
                onClick={undo}
                disabled={!canUndo}
                aria-keyshortcuts="Z"
              >
                <Undo2 size={16} aria-hidden />
                Undo
              </button>
            </div>
          )}

          <div
            ref={surface}
            className={styles.surface}
            data-card={expanded ? undefined : item?.id}
            data-next={Boolean(next)}
          >
            {item ? (
              <div className={styles.front} key={item.id}>
                <OpportunityCard
                  item={item}
                  href={listingHref(filters, item.id)}
                />
                <span className={styles.intent} aria-hidden>
                  <SaveHeart size={20} /> {alreadySaved ? "Keep" : "Save"}
                </span>
                <span className={styles.intent} aria-hidden>
                  <X size={19} /> Skip
                </span>
              </div>
            ) : (
              <div className={styles.empty}>
                {matches.length ? (
                  <>
                    <BookOpen size={34} aria-hidden />
                    <h2>You’ve reviewed every match.</h2>
                    <p>
                      See your shortlist or take another look at these listings.
                    </p>
                    <div>
                      <Link
                        href="/dashboard/student/saved"
                        className={styles.primary}
                        prefetch={false}
                        aria-busy={pending > 0}
                        onNavigate={visitSaved}
                      >
                        {pending ? "Updating…" : "Open Saved"}
                      </Link>
                      <button
                        className={styles.secondary}
                        type="button"
                        onClick={restart}
                      >
                        <RotateCcw size={17} aria-hidden /> Restart deck
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <SearchX size={32} aria-hidden />
                    <h2>
                      {hasFilters
                        ? "No matches for these filters"
                        : "No open listings yet"}
                    </h2>
                    <p>
                      {hasFilters
                        ? "Remove a filter or try a broader keyword."
                        : "Check back as new listings are verified."}
                    </p>
                    {hasFilters ? (
                      <button
                        className={styles.primary}
                        type="button"
                        onClick={() => apply(emptyFilters)}
                      >
                        Reset filters
                      </button>
                    ) : (
                      <div>
                        <Link
                          href="/dashboard/student/saved"
                          prefetch={false}
                          className={styles.primary}
                          aria-busy={pending > 0}
                          onNavigate={visitSaved}
                        >
                          {pending ? "Updating…" : "Open Saved"}
                        </Link>
                        <Link
                          href="/dashboard/student/opportunities"
                          prefetch={false}
                          className={styles.secondary}
                        >
                          Browse opportunities
                        </Link>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            {leaving && leaving.nextId === item?.id && (
              <div
                aria-hidden
                inert
                key={leaving.item.id}
                className={styles.leaving}
                data-move={leaving.action}
                style={{
                  transform: `translateX(${leaving.offset}px) rotate(${Math.max(-8, Math.min(8, leaving.offset * 0.034))}deg)`,
                }}
                onAnimationEnd={(event) => {
                  if (event.target === event.currentTarget) setLeaving(null);
                }}
              >
                <OpportunityCard item={leaving.item} />
              </div>
            )}
          </div>

          {item && (
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => turn("skip")}
                aria-keyshortcuts="ArrowLeft"
              >
                <X size={18} aria-hidden /> Skip
              </button>
              <button
                className={styles.secondary}
                type="button"
                aria-haspopup="dialog"
                aria-label="View details"
                onClick={() => openDetails(item.id)}
              >
                <BookOpen size={18} aria-hidden /> Details
              </button>
              <button
                type="button"
                className={styles.primary}
                onClick={() => turn("save")}
                aria-keyshortcuts="ArrowRight"
              >
                <SaveHeart filled={confirmedIds.has(item.id)} />
                {alreadySaved ? (
                  <>
                    Keep <span>saved</span>
                  </>
                ) : (
                  "Save"
                )}
              </button>
            </div>
          )}

          <p
            role="status"
            aria-atomic="true"
            className={styles.status}
            data-visible={pending > 0 || addedToSaved}
          >
            <span className="sr-only">
              {announcement}{" "}
              {item
                ? `Card ${index + 1} of ${matches.length}. ${item.title}.`
                : `${matches.length} matches.`}
            </span>
            {pending ? (
              "Updating Saved…"
            ) : addedToSaved && last ? (
              <span className={styles.receipt} onAnimationEnd={clearReceipt}>
                <SaveHeart
                  size={19}
                  filled
                  confirmed={receipt === last.item.id}
                />{" "}
                Added to Saved
              </span>
            ) : null}
          </p>
          {Array.from(failures, ([id, desired]) => (
            <div className={styles.error} role="alert" key={id}>
              <span>
                Couldn’t confirm {desired ? "saving" : "removing"}{" "}
                {rows.find((row) => row.id === id)?.title || "this listing"}.
              </span>
              <button
                type="button"
                className={styles.link}
                onClick={() => save(id, desired)}
              >
                Retry {desired ? "save" : "removal"}
              </button>
            </div>
          ))}
          <div id="discover-hint" className={styles.hint}>
            {item ? (
              <>
                <p>
                  <ArrowLeft size={15} aria-hidden /> Swipe to skip
                  <span>
                    Swipe to save <ArrowRight size={15} aria-hidden />
                  </span>
                </p>
                <p className={styles.keyboard}>
                  Focus the deck and use the arrow keys. Press Z to undo.
                </p>
                <p>Skipping keeps earlier saves.</p>
              </>
            ) : matches.length ? (
              <p>Restarting keeps your saved opportunities.</p>
            ) : null}
          </div>
          <noscript>
            Enable JavaScript to swipe or{" "}
            <Link href="/dashboard/student/opportunities">
              browse the directory
            </Link>
            .
          </noscript>
        </div>
      </div>
      {expanded && (
        <ListingDialog
          item={item}
          href={listingHref(filters, item.id)}
          applyHref={listingHref(filters, item.id, "apply")}
          saved={confirmedIds.has(item.id)}
          confirmed={receipt === item.id}
          clearReceipt={clearReceipt}
          toggle={() => save(item.id, !alreadySaved)}
          dismiss={closeDetails}
          pending={isPending(item.id)}
          failed={failures.has(item.id)}
          retry={() => save(item.id, failures.get(item.id) ?? !alreadySaved)}
        />
      )}
    </div>
  );
}
