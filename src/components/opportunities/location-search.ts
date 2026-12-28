import { useEffect, useState } from "react";
import { states } from "./location-options";

type LocationPage = {
  counts: Record<string, number>;
  locations: string[];
  total: number;
};
const regions = new Set<string>(["other", ...states.map(([code]) => code)]);

function validPage(value: unknown): value is LocationPage {
  if (!value || typeof value !== "object") return false;
  const { counts, locations, total } = value as Partial<LocationPage>;
  return Boolean(
    counts &&
    typeof counts === "object" &&
    !Array.isArray(counts) &&
    Object.entries(counts).every(
      ([region, count]) =>
        regions.has(region) && Number.isSafeInteger(count) && count >= 0,
    ) &&
    Array.isArray(locations) &&
    locations.length <= 64 &&
    locations.every(
      (label) => typeof label === "string" && label && label.length <= 256,
    ) &&
    new Set(locations).size === locations.length &&
    typeof total === "number" &&
    Number.isSafeInteger(total) &&
    locations.length === Math.min(total, 64),
  );
}

// Fetch only while a high-cardinality map is open. Preserve all-state counts
// between searches, but never offer another region's labels during a request.
export function useLocationSearch(
  enabled: boolean,
  region: string,
  term: string,
) {
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    page: LocationPage | null;
    counts?: LocationPage["counts"];
  }>();
  const query = term.trim();
  const key = JSON.stringify([region, query, attempt]);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let disposed = false;
    const timer = window.setTimeout(
      async () => {
        const timeout = window.setTimeout(() => controller.abort(), 12000);
        try {
          const params = new URLSearchParams();
          if (region) params.set("region", region);
          if (query) params.set("q", query);
          const response = await fetch(
            "/api/opportunities/locations" + (params.size ? "?" + params : ""),
            {
              cache: "no-store",
              signal: controller.signal,
              redirect: "error",
            },
          );
          const page: unknown = response.ok ? await response.json() : null;
          if (!validPage(page)) throw new Error("Location choices unavailable");
          if (!disposed) setResult({ key, page, counts: page.counts });
        } catch {
          if (!disposed)
            setResult((last) => ({ key, page: null, counts: last?.counts }));
        } finally {
          window.clearTimeout(timeout);
        }
      },
      query ? 220 : 0,
    );
    return () => {
      disposed = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [enabled, key, region, query]);
  const page = enabled && result?.key === key ? result.page : undefined;
  return {
    page,
    counts: enabled ? result?.counts : undefined,
    loading: enabled && page === undefined,
    failed: page === null,
    retry: () => retry((n) => n + 1),
  };
}
