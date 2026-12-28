import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import { formatOpportunityEnum } from "@/components/opportunities/opportunity-presentation";
import type { PublicOpportunity } from "./opportunities";

export function metadataDescription(
  opportunity: Pick<
    PublicOpportunity,
    "shortDescription" | "description" | "type" | "location" | "deadline"
  > & { organization: { name: string } },
) {
  const description =
    opportunity.shortDescription ||
    opportunity.description ||
    `Review this verified ${formatOpportunityEnum(opportunity.type).toLowerCase()} opportunity from ${opportunity.organization.name}.`;
  const location = opportunity.location?.trim();
  const date =
    opportunity.deadline && formatOfficialDeadline(opportunity.deadline);
  const prefix = [
    date ? "Deadline " + date : null,
    location && !description.includes(location) ? location : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const summary = description.replace(/\s+/g, " ").trim();
  const text = [prefix, summary].filter(Boolean).join(". ");
  if (text.length <= 160) return text;
  const lead = text
    .slice(0, 159)
    .replace(/\s+\S*$/, "")
    .trimEnd();
  const sentence = lead.lastIndexOf(". ");
  return sentence >= 100
    ? lead.slice(0, sentence + 1)
    : lead.replace(/[,;:]$/, "") + "…";
}
