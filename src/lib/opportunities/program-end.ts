// Program end dates are inclusive UTC calendar dates. This is independent of
// application deadlines, which may specify a precise closing time.
export function programVisibleSince(now: Date): Date {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  return start;
}

export function programHasEnded(
  endsAt: Date | null | undefined,
  now: Date,
): boolean {
  return endsAt != null && endsAt < programVisibleSince(now);
}
