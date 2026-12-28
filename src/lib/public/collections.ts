export const maxItems = 12;
export function collectionIds(raw: unknown) {
  if (typeof raw !== "string" || raw.length > 1600) return [];
  return [
    ...new Set(raw.split(",").filter((x) => /^[a-zA-Z0-9_-]{1,128}$/.test(x))),
  ].slice(0, maxItems);
}

export function sharedPath(ids: string[], ref: string | null) {
  const query = new URLSearchParams();
  if (ids.length) query.set("items", ids.join(","));
  if (ref) query.set("ref", ref);
  return (
    (ids.length ? "/opportunities/collection" : "/opportunities") +
    (query.size ? "?" + query.toString() : "")
  );
}

export function widgetSnippet(url: string, count: number) {
  const target = new URL(url);
  if (!["http:", "https:"].includes(target.protocol))
    throw new Error("Expected a public web link.");
  const href = target.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  return (
    '<aside aria-label="FP Discover"><strong>Considering healthcare?</strong><p>Check eligibility, application dates and funding with each host.</p><a href="' +
    href +
    '">' +
    (count
      ? "View our healthcare shortlist"
      : "Explore healthcare opportunities") +
    " on FP Discover →</a></aside>"
  );
}
