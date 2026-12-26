import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { DeckBatch, DeckPage } from "../listing";
import { useDeckRequest } from "./network";

export const undoLimit = 12;
const prefetchAt = 5;

// Retain enough preceding cards for undo, even when a prefetch completes
// immediately. A response can add at most 16 cards to the retained 17.
export function appendBatch(current: DeckPage, batch: DeckBatch): DeckPage {
  const oldIds = new Set(current.rows.map((row) => row.id));
  const incoming = batch.rows.filter((row) => {
    if (oldIds.has(row.id)) return false;
    oldIds.add(row.id);
    return true;
  });
  const removed = Math.max(0, current.rows.length - undoLimit - prefetchAt);
  const rows = current.rows.slice(removed).concat(incoming);
  const retained = new Set(rows.map((row) => row.id));
  const incomingIds = new Set(incoming.map((row) => row.id));
  const saved = [
    ...current.saved.filter((id) => retained.has(id)),
    ...new Set(batch.saved.filter((id) => incomingIds.has(id))),
  ];
  const offset = current.offset + removed;
  const end = offset + rows.length;
  return {
    ...current,
    rows,
    saved,
    offset,
    next: batch.next,
    requestedId: null,
    total: batch.next ? Math.max(current.total, end + 1) : end,
  };
}

export function useDiscoverWindow({
  viewer,
  initial,
  filterKey,
  cardId,
  complete,
  move,
}: {
  viewer: string;
  initial: DeckPage;
  filterKey: string;
  cardId: string | null;
  complete: boolean;
  move: (id?: string) => void;
}) {
  const [page, setPage] = useState(initial);
  const [revision, setRevision] = useState(0);
  const [appliedRevision, setAppliedRevision] = useState(0);
  const same = page.filterKey === filterKey;
  const found = cardId
    ? page.rows.findIndex((row) => row.id === cardId)
    : page.offset === 0
      ? 0
      : -1;
  const atEdge = Boolean(cardId && cardId === page.next?.id);
  const missing = found < 0 && !atEdge && cardId !== page.requestedId;
  const needPage =
    !same ||
    revision !== appliedRevision ||
    (!complete && (missing || (!cardId && page.offset > 0)));
  const position = atEdge ? page.rows.length : Math.max(0, found);
  const item = needPage || complete ? undefined : page.rows[position];
  const nextId = item
    ? (page.rows[position + 1]?.id ?? page.next?.id)
    : undefined;
  const index = complete ? page.total : page.offset + position;
  const prefetch =
    !complete && page.next && page.rows.length - position <= prefetchAt;
  const requestPage = needPage;
  const params = new URLSearchParams(filterKey);
  if (requestPage) {
    params.set("mode", "page");
    if (cardId) params.set("card", cardId);
    if (complete) params.set("reviewed", "all");
  } else if (prefetch && page.next) {
    params.set("mode", "next");
    params.set("cursor", page.next.cursor);
  }
  const query = requestPage || prefetch ? params.toString() : null;
  // A save can settle after the server took a snapshot but before this
  // browser receives it. Overlay only changes confirmed during that read.
  // Every subsequent read starts with an empty set, including on tab return.
  const concurrent = useRef<Map<string, boolean> | null>(null);
  useLayoutEffect(() => {
    concurrent.current = query ? new Map() : null;
    return () => {
      concurrent.current = null;
    };
  }, [query]);

  function reconcile(snapshot: DeckPage) {
    const updates = concurrent.current;
    if (!updates?.size) return snapshot;
    const saved = new Set(snapshot.saved);
    for (const { id } of snapshot.rows) {
      if (updates.get(id)) saved.add(id);
      else if (updates.has(id)) saved.delete(id);
    }
    return { ...snapshot, saved: [...saved] };
  }

  const { value, error, retry } = useDeckRequest<DeckPage | DeckBatch>(
    viewer,
    query,
    0,
    (result: DeckPage | DeckBatch) => {
      if ("total" in result) {
        if (result.filterKey !== filterKey) return;
        setPage(reconcile(result));
        setAppliedRevision(revision);
        if (cardId && result.rows[0]?.id !== cardId) move(result.rows[0]?.id);
        return;
      }
      const merged = appendBatch(page, result);
      // A sentinel may expire between requests. The cursor still denotes the
      // last delivered card and the server has rechecked every successor.
      if (atEdge) {
        const first =
          merged.rows.find((row) => !page.rows.some((old) => old.id === row.id))
            ?.id ?? merged.next?.id;
        if (cardId !== first) move(first);
      }
      setPage(reconcile(merged));
    },
  );
  useEffect(() => {
    function refresh() {
      if (document.visibilityState === "visible") setRevision((n) => n + 1);
    }
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);
  useEffect(() => {
    const next = page.rows[position + 1];
    if (!next || !item || next.type === item.type) return;
    const image = new Image();
    image.fetchPriority = "low";
    image.src = "/model/guide/" + next.type.toLowerCase() + ".webp";
  }, [item, page.rows, position]);

  function confirm(id: string, saved: boolean) {
    concurrent.current?.set(id, saved);
    setPage((current) => {
      if (!current.rows.some((row) => row.id === id)) return current;
      const ids = new Set(current.saved);
      if (saved) ids.add(id);
      else ids.delete(id);
      return { ...current, saved: [...ids] };
    });
  }
  return {
    item,
    nextId,
    index,
    total: same ? page.total : 0,
    rows: page.rows,
    saved: page.saved,
    loading: needPage || (!complete && atEdge),
    error:
      value && "total" in value && value.filterKey !== filterKey
        ? "refresh"
        : error,
    retry() {
      concurrent.current?.clear();
      retry();
    },
    confirm,
  };
}
