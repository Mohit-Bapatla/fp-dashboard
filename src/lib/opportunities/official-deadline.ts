// FP stores calendar days at UTC midnight, and other values as precise
// instants (also used by the reminder worker). Never turn a timed application
// cutoff into a later, unqualified calendar date for the person applying.
const day = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function formatOfficialDeadline(value: Date | number) {
  const stamp = typeof value === "number" ? value : +value;
  const label = day.format(stamp);
  if (stamp % 86400000 === 0) return label;
  const time = new Date(stamp).toISOString().slice(11, 16);
  return label + " · " + time + " UTC";
}
