// Shared allowlists. Never put raw locations, queries, titles or account IDs in events.
export const measurementSeconds = 31 * 86400;
export const insightEvents = ["visit", "detail", "outbound"] as const;
export type InsightEvent = (typeof insightEvents)[number];

export function acquisitionChannel(value: unknown) {
  const input = typeof value === "string" ? value.toLowerCase() : "";
  return [
    "instagram",
    "newsletter",
    "school",
    "chapter",
    "linkedin",
    "external",
    "tiktok",
    "ambassador",
    "counselor",
  ].includes(input)
    ? input
    : "direct";
}

export function insightPage(path: string): "visit" | "detail" | null {
  if (
    /^\/opportunities\/(?!guides(?:\/|$)|collection(?:\/|$))[^/]+\/?$/.test(
      path,
    )
  )
    return "detail";
  if (
    path === "/" ||
    /^\/(opportunities|students|chapters|share)(\/|$)/.test(path) ||
    /^\/dashboard\/student(?:\/?$|\/(?:opportunities|discover|saved|applications)(\/|$))/.test(
      path,
    )
  )
    return "visit";
  return null;
}

export function referralCandidate(value: unknown) {
  return typeof value === "string" && /^[scah][A-Za-z0-9_-]{32}$/.test(value)
    ? value
    : null;
}

export function visibleCount(count: number) {
  return count > 0 && count < 5 ? "<5" : String(count);
}

export function visiblePercent(numerator: number, denominator: number) {
  if (
    denominator < 5 ||
    (numerator > 0 && numerator < 5) ||
    (numerator < denominator && denominator - numerator < 5)
  )
    return "—";
  return ((100 * numerator) / denominator).toFixed(1) + "%";
}
