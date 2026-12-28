import type { EligibilityCategory } from "@/lib/matching/opportunity-eligibility";

const labels: Record<EligibilityCategory, string> = {
  STRONG_MATCH: "Strong match",
  POSSIBLE_MATCH: "Possible match",
  NOT_ELIGIBLE: "May not qualify",
};

export function EligibilityBadge({
  category,
  insufficientInformation = false,
}: {
  category: EligibilityCategory;
  insufficientInformation?: boolean;
}) {
  const color =
    category === "STRONG_MATCH"
      ? "bg-muted text-primary"
      : category === "NOT_ELIGIBLE"
        ? "bg-error/10 text-error"
        : "bg-accent-warm/20 text-warning";
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-bold ${color}`}
    >
      {category === "POSSIBLE_MATCH" && insufficientInformation
        ? "Insufficient information"
        : labels[category]}
    </span>
  );
}
