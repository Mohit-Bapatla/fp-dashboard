import { revenueProgress, type RevenueSnapshot } from "./revenue";

// Reviewed public aggregate only. Keep the previous verified close for
// fallback. See docs/REVENUE_IMPLEMENTATION.md before updating either.
const approved: RevenueSnapshot = {
  totalCents: 1_736_068,
  verifiedOn: "2026-12-14",
  goalCents: 5_000_000,
  deadline: "2027-08-31",
};

// Called from the server route. A deployment may override the entire record
// atomically with a finance-approved public close.
export function getRevenue(
  raw = process.env.FP_VERIFIED_REVENUE,
  now = new Date(),
) {
  const previous = revenueProgress(approved, now);
  if (!raw || raw.length > 512) return previous;
  try {
    const candidate = revenueProgress(JSON.parse(raw), now);
    if (candidate && candidate.verifiedOn >= approved.verifiedOn)
      return candidate;
  } catch {
    // Do not log environment contents, even for malformed input.
  }
  return previous;
}
