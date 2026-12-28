import { useState, useSyncExternalStore } from "react";
import { filterQuery, type Filters } from "./filters";

const path = "/dashboard/student/discover";

export function listingHref(
  filters: Filters,
  id: string,
  destination: "details" | "apply" = "details",
) {
  const params = filterQuery(filters);
  params.set("from", "discover");
  params.set("card", id);
  const base = `/dashboard/student/opportunities/${encodeURIComponent(id)}`;
  return `${base}${destination === "apply" ? "/apply" : ""}?${params}`;
}

/**
 * Filters and details are reversible browser history entries. Swipes move
 * the cursor within the current entry. WebKit rejects high-frequency writes
 * to history, so coalesce only rapid cursor changes, never the UI update.
 */
function createDeckHistory() {
  let pending: string | null = null;
  let timer: number | undefined;
  let lastWrite = -Infinity;
  let notify: (() => void) | undefined;

  function current() {
    return pending ?? location.search.slice(1) + location.hash;
  }

  function flush() {
    window.clearTimeout(timer);
    if (pending === null || location.pathname !== path) return;
    window.history.replaceState(
      null,
      "",
      path + (pending ? "?" + pending : ""),
    );
    lastWrite = performance.now();
    pending = null;
  }

  function restore() {
    window.clearTimeout(timer);
    pending = null;
    notify?.();
  }

  function subscribe(listener: () => void) {
    notify = listener;
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    window.addEventListener("pagehide", flush);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", restore);
      window.removeEventListener("pagehide", flush);
      notify = undefined;
    };
  }

  function navigateDeck(
    filters: Filters,
    position: "filter" | "card" | "restart",
    cardId?: string,
  ) {
    const params = filterQuery(filters);
    if (position === "card") {
      if (cardId) params.set("card", cardId);
      else params.set("reviewed", "all");
    }
    if (position === "filter") {
      flush();
      window.history.pushState(
        null,
        "",
        path + (params.size ? "?" + params : ""),
      );
    } else {
      pending = params.toString();
      const remaining = lastWrite + 160 - performance.now();
      window.clearTimeout(timer);
      if (remaining > 0) timer = window.setTimeout(flush, remaining);
      else flush();
    }
    notify?.();
  }

  function openDetails(id: string) {
    flush();
    const hash = "#listing-" + encodeURIComponent(id);
    window.history.pushState({ discoverDetail: hash }, "", hash);
    notify?.();
  }

  function closeDetails() {
    if (
      location.hash &&
      window.history.state?.discoverDetail === location.hash
    ) {
      window.history.back();
    } else {
      window.history.replaceState(
        null,
        "",
        location.pathname + location.search,
      );
      notify?.();
    }
  }

  return { current, subscribe, navigateDeck, openDetails, closeDetails, flush };
}

export function useDiscoverLocation(initialQuery: string) {
  const [history] = useState(createDeckHistory);
  const query = useSyncExternalStore(
    history.subscribe,
    history.current,
    () => initialQuery,
  );
  const [search, hash] = query.split("#");
  const params = new URLSearchParams(search);
  const card = params.get("card");
  const cardId = card && /^[a-zA-Z0-9_-]{1,128}$/.test(card) ? card : null;
  const complete = !cardId && params.get("reviewed") === "all";
  params.delete("card");
  params.delete("reviewed");
  return {
    filterKey: params.toString(),
    cardId,
    complete,
    hash,
    navigateDeck: history.navigateDeck,
    openDetails: history.openDetails,
    closeDetails: history.closeDetails,
    flush: history.flush,
  };
}
