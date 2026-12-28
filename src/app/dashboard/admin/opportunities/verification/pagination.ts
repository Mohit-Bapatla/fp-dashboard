import { getPagination, getTotalPages } from "@/lib/pagination";

export const verificationQueues = [
  "listings",
  "sources",
  "reports",
  "runs",
] as const;
export type VerificationQueue = (typeof verificationQueues)[number];
export type VerificationSearch = Partial<
  Record<`${VerificationQueue}Page`, string | string[]>
>;

function pageWindow(
  raw: string | string[] | undefined,
  total: number,
  size: number,
) {
  const requested =
    typeof raw === "string" && /^[1-9]\d*$/.test(raw) ? Number(raw) : 1;
  const totalPages = getTotalPages(total, size);
  // A decision can remove the final row of a page. Keep the previous page
  // reachable without sending an unchecked offset to the database.
  const page = Number.isSafeInteger(requested)
    ? Math.min(requested, totalPages)
    : 1;
  const { skip, take } = getPagination(page, size);
  return { page, total, totalPages, range: { skip, take } };
}

export function verificationPages(
  params: VerificationSearch,
  totals: Record<VerificationQueue, number>,
) {
  return {
    listings: pageWindow(params.listingsPage, totals.listings, 10),
    sources: pageWindow(params.sourcesPage, totals.sources, 10),
    reports: pageWindow(params.reportsPage, totals.reports, 10),
    runs: pageWindow(params.runsPage, totals.runs, 5),
  };
}

export type VerificationPages = ReturnType<typeof verificationPages>;

export function verificationPageHref(
  pages: VerificationPages,
  section: VerificationQueue,
  page: number,
) {
  const params = new URLSearchParams();
  for (const key of verificationQueues) {
    const current = key === section ? page : pages[key].page;
    if (current > 1) params.set(`${key}Page`, String(current));
  }
  const query = params.toString();
  return `/dashboard/admin/opportunities/verification${query ? `?${query}` : ""}#${section}`;
}
