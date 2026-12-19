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
export function RestoreListingPosition() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id.startsWith("listing-")) return;
    const frame = requestAnimationFrame(() => {
      const card = document.getElementById(id);
      if (!card) return;
      card.scrollIntoView({ block: "start", behavior: "instant" });
      card
        .querySelector<HTMLAnchorElement>("h2 a, h3 a")
        ?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return null;
}
