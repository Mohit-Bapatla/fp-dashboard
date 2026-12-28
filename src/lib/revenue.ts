export type RevenueSnapshot = {
  totalCents: number;
  verifiedOn: string;
  goalCents: number;
  deadline: string;
};

const chicago = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Chicago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function dateLabel(date: string, day = true) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: day ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(new Date(date + "T00:00:00Z"));
}

function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\d$/.test(value))
    return false;
  const date = new Date(value + "T00:00:00Z");
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const whole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
export function money(cents: number, compact = false) {
  return (compact && cents % 100 === 0 ? whole : dollars).format(cents / 100);
}

function fundedText(percent: number) {
  if (percent > 0 && percent < 0.1) return "<0.1%";
  if (percent < 100 && percent >= 99.95) return ">99.9%";
  if (percent > 100 && percent < 100.05) return ">100%";
  return percent.toLocaleString("en-US", { maximumFractionDigits: 1 }) + "%";
}

export function revenueProgress(
  snapshot: RevenueSnapshot | null,
  now = new Date(),
) {
  if (!snapshot) return null;
  const { totalCents, verifiedOn, goalCents, deadline } = snapshot;
  const parts = chicago.formatToParts(now);
  const today = ["year", "month", "day"]
    .map((type) => parts.find((p) => p.type === type)?.value)
    .join("-");
  if (
    !Number.isSafeInteger(totalCents) ||
    totalCents < 0 ||
    !Number.isSafeInteger(goalCents) ||
    goalCents < 5 ||
    !isDate(verifiedOn) ||
    !isDate(deadline) ||
    verifiedOn > today ||
    verifiedOn > deadline
  )
    return null;

  const ratio = totalCents / goalCents;
  const percent = ratio * 100;
  const remainingCents = Math.max(0, goalCents - totalCents);
  const ended = today > deadline;
  const goalLabel =
    money(goalCents, true) + " goal by " + dateLabel(deadline, false);
  return {
    totalCents,
    goalCents,
    verifiedOn,
    deadline,
    remainingCents,
    percent,
    ended,
    goalLabel,
    amount: money(totalCents),
    verifiedLabel: dateLabel(verifiedOn),
    deadlineLabel: dateLabel(deadline),
    fill: Math.min(1, ratio),
    funded: fundedText(percent) + " funded",
    status:
      totalCents > goalCents
        ? "Goal exceeded"
        : totalCents === goalCents
          ? "Goal reached"
          : money(remainingCents) +
            " " +
            (ended ? "short as of this update" : "remaining"),
    milestones: Array.from({ length: 5 }, (_, i) => {
      const value = Math.round(goalCents * ((i + 1) / 5));
      return {
        value,
        label:
          value % 100000 === 0
            ? "$" + value / 100000 + "k"
            : money(value, true),
        summary:
          money(value, true) +
          (value <= totalCents
            ? " reached"
            : " · " +
              money(value - totalCents) +
              (ended ? " short" : " to go")),
        reached: value <= totalCents,
      };
    }),
  };
}
export type RevenueProgress = ReturnType<typeof revenueProgress>;
