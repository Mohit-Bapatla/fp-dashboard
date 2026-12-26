"use client";

import { useEffect } from "react";

// Small line drawings for local illustrations only. Keep the original source,
// alt text and responsive candidates, so a successful reload can take over.
const folio = `<g fill="#fff9e8" stroke="#21624c" stroke-width="3" stroke-linejoin="round">
<path d="M12 44q17-1 38 10 21-11 38-10v36q-22 0-38 8-16-8-38-8z" fill="#b8d7ae"/>
<path d="M18 38q20 0 32 10 12-10 32-10v35q-15-1-32 9-17-10-32-9zM50 49v33"/>
<path d="M50 47Q48 26 29 25q3 14 21 14 0-24 21-26-1 17-20 18" fill="#94bc80"/>
</g>`;
const greenhouse = `<circle cx="50" cy="44" r="36" fill="#ffdda0"/>
<g fill="#ecf2de" stroke="#21624c" stroke-width="1.4" stroke-linejoin="round">
<path d="M-15 85h130M-7 85V52a18 18 0 0 1 36 0v33m42 0V52a18 18 0 0 1 36 0v33M29 85V40a21 21 0 0 1 42 0v45z"/>
<path d="M50 18v-6m-21 28h42M50 19q-21 18 0 21V19q21 18 0 21M-7 52h36m42 0h36M11 85V34m78 0v51M-7 67h36m42 0h36" fill="none"/>
<path d="M39 85V62a11 11 0 0 1 22 0v23M50 51v34M38 65h24" fill="#f8c797"/>
<path d="M-18 85q-3-9 7-9 2-12 13-4 6-6 10 1 12-1 9 12zm97 0q-3-9 7-9 2-12 13-4 6-6 10 1 12-1 9 12z" fill="#a3bf82"/>
</g>`;

function recover(image: HTMLImageElement) {
  const source = image.getAttribute("src");
  if (
    !source?.startsWith("/model/") ||
    source.includes("chapter-book") ||
    !image.closest(".fp-studio") ||
    !image.complete
  )
    return;
  if (image.naturalWidth > 0) {
    if (image.hasAttribute("data-art-unavailable")) {
      image.removeAttribute("data-art-unavailable");
      image.style.removeProperty("--fp-sketch");
    }
    return;
  }
  const width = Number(image.getAttribute("width")) || 100;
  const height = Number(image.getAttribute("height")) || 100;
  const drawing = source.endsWith("/greenhouse.webp") ? greenhouse : folio;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 100 100">${drawing}</svg>`;
  image.style.setProperty(
    "--fp-sketch",
    `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
  );
  image.setAttribute("data-art-unavailable", "");
}

export function ArtworkRecovery() {
  useEffect(() => {
    function inspect(event: Event) {
      if (event.target instanceof HTMLImageElement) recover(event.target);
    }
    document.addEventListener("error", inspect, true);
    document.addEventListener("load", inspect, true);
    // A cached failure may happen before hydration.
    document
      .querySelectorAll<HTMLImageElement>(".fp-studio img")
      .forEach(recover);
    return () => {
      document.removeEventListener("error", inspect, true);
      document.removeEventListener("load", inspect, true);
    };
  }, []);
  return null;
}
