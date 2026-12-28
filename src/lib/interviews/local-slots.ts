/** Resolve a browser-local wall time without silently moving through a clock change. */
export function localInstants(input: string): Date[] {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input)) return [];
  const first = new Date(input);
  const wall = new Date(input + ":00Z").getTime();
  const offset = first.getTimezoneOffset();
  const matches = (value: Date) =>
    value.getTime() - value.getTimezoneOffset() * 60_000 === wall;
  if (
    !matches(first) ||
    !Number.isFinite(wall) ||
    !new Date(wall).toISOString().startsWith(input + ":")
  )
    return [];

  // ECMAScript picks the earlier instant in a repeated hour. Derive the
  // other offset from the following day (some transitions are 30 minutes).
  const laterOffset = new Date(
    first.getTime() + 86_400_000,
  ).getTimezoneOffset();
  const later = new Date(first.getTime() + (laterOffset - offset) * 60_000);
  return later > first && matches(later) ? [first, later] : [first];
}

export type LocalSlot = {
  start: string;
  end: string;
  startChoice: string;
  endChoice: string;
};

export function resolveSlot(slot: LocalSlot) {
  const times = (field: "start" | "end") => {
    const value = slot[field];
    const choices = localInstants(value);
    const instant =
      choices.length === 1
        ? choices[0]
        : choices.find(
            (candidate) =>
              candidate.toISOString() ===
              slot[field === "start" ? "startChoice" : "endChoice"],
          );
    const issue =
      value && !choices.length
        ? "That time does not exist in your time zone. Choose another time."
        : "";
    return { instant, choices, issue };
  };
  const start = times("start");
  const end = times("end");
  if (start.instant && end.instant && end.instant <= start.instant)
    end.issue = "Choose an end after the start.";
  const line =
    start.instant && end.instant && !end.issue
      ? start.instant.toISOString() + " | " + end.instant.toISOString()
      : null;
  return { start, end, line };
}
