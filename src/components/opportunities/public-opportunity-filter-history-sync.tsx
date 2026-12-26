"use client";

import { useEffect, useRef } from "react";

export function PublicOpportunityFilterHistorySync({
  stateKey,
}: {
  stateKey: string;
}) {
  const markerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    markerRef.current?.closest("form")?.reset();
  }, [stateKey]);

  useEffect(() => {
    const restoreCanonicalValues = () => {
      markerRef.current?.closest("form")?.reset();
    };

    window.addEventListener("pageshow", restoreCanonicalValues);
    return () => {
      window.removeEventListener("pageshow", restoreCanonicalValues);
    };
  }, []);

  return <span aria-hidden="true" className="hidden" ref={markerRef} />;
}

// On a streamed return from the detail page, Next may resolve the hash before
// the database results have replaced the loading state.
export function RestoreListingPosition({
  fallbackFor,
}: {
  fallbackFor?: string;
}) {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id.startsWith("listing-")) return;
    const origin = window.location.href;
    const listeners = new AbortController();
    let frame: number | undefined;

    function cancel() {
      listeners.abort();
      if (frame !== undefined) cancelAnimationFrame(frame);
    }

    function restore() {
      listeners.abort();
      if (window.location.href !== origin) return;
      const card =
        document.getElementById(id) ??
        (id === fallbackFor
          ? document.getElementById("directory-return-notice")
          : null);
      if (!card) return;
      const focus = document.activeElement;
      // WebKit may put focus on the route landmark during navigation.
      // Leave any specific link or control the visitor chose alone.
      if (
        focus &&
        focus !== document.body &&
        focus.id !== "main-content" &&
        focus !== card
      )
        return;
      card.scrollIntoView({ block: "start", behavior: "instant" });
      card
        .querySelector<HTMLAnchorElement>("h2 a, h3 a, a[data-reopen]")
        ?.focus({ preventScroll: true });
    }

    function schedule() {
      frame = requestAnimationFrame(restore);
    }

    // Firefox can reset focus during native fragment navigation at load.
    // A client-side return already has a loaded document and can run next frame.
    const { signal } = listeners;
    for (const event of ["pointerdown", "keydown", "wheel", "touchstart"]) {
      window.addEventListener(event, cancel, { passive: true, signal });
    }
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true, signal });
    return cancel;
  }, [fallbackFor]);
  return null;
}
