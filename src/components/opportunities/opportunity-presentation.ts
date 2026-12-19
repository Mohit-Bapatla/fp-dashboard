import type { GradeLevelCode } from "@/generated/prisma/enums";
import {
  formatGradeLevelCode,
  gradeLevelCodes,
} from "@/lib/matching/grade-levels";

export function formatOpportunityEnum(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const formatter = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatOpportunityDate(value: Date | null) {
  return value ? formatter.format(value) : null;
}

export function opportunityLocation({
  location,
  city,
  state,
  country,
}: {
  location: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
}) {
  return (
    location ||
    [city, state, country].filter(Boolean).join(", ") ||
    "Location not listed"
  );
}

export function deadlineLabel({
  deadline,
  isRolling,
  availabilityStatus,
}: {
  deadline: Date | null;
  isRolling: boolean;
  availabilityStatus: string;
}) {
  if (isRolling || availabilityStatus === "ROLLING")
    return "Rolling applications";
  return deadline
    ? `Due ${formatOpportunityDate(deadline)}`
    : "No published deadline";
}

// Collapse complete cohorts and consecutive high-school grades without implying
// that any skipped year is eligible. Details retain the full published list.
export function educationLabel(codes: GradeLevelCode[]) {
  const grades = gradeLevelCodes.filter((code) => codes.includes(code));
  const highSchool = grades
    .filter((code) => code.startsWith("HS_"))
    .map((code) => Number(code.slice(3)));
  const college = grades.filter((code) => code.startsWith("COLLEGE_"));
  const rest = grades.filter(
    (code) => !code.startsWith("HS_") && !code.startsWith("COLLEGE_"),
  );
  const labels = [];
  if (highSchool.length === 4) labels.push("High school");
  else if (highSchool.length) {
    const first = highSchool[0],
      last = highSchool[highSchool.length - 1];
    if (highSchool.length === 1) labels.push(`Grade ${first}`);
    else if (last - first + 1 === highSchool.length)
      labels.push(`Grades ${first}–${last}`);
    else labels.push(`Grades ${highSchool.join(", ")}`);
  }
  if (college.length === 4) labels.push("College");
  else labels.push(...college.map(formatGradeLevelCode));
  if (rest.includes("GAP_YEAR_POST_BACC")) labels.push("Gap year / post-bacc");
  if (rest.includes("GRADUATE")) labels.push("Graduate");
  if (rest.includes("MEDICAL")) labels.push("Medical school");
  return labels.join(" · ") || "Education level not listed";
}

export function ageLabel(minimum: number | null, maximum: number | null) {
  if (minimum != null && maximum != null)
    return minimum === maximum
      ? `Age ${minimum}`
      : `Ages ${minimum}–${maximum}`;
  if (minimum != null) return `Age ${minimum}+`;
  if (maximum != null) return `Up to age ${maximum}`;
  return null;
}

/** Imported requirements may be field identifiers or plain-language notes. */
export function requirementLabel(value: string) {
  if (!/^[a-z][a-zA-Z_]*$/.test(value)) return value;
  const words = value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\bgpa\b/g, "GPA");
  return words[0].toUpperCase() + words.slice(1);
}
