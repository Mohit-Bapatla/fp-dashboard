import type { Prisma } from "@/generated/prisma/client";
import { getOpportunityOpening } from "@/components/opportunities/opportunity-presentation";
import {
  evaluateOpportunityEligibility,
  type EligibilityStudent,
} from "@/lib/matching/opportunity-eligibility";
import { isOpportunitySubmittable } from "@/lib/opportunities/student-visibility";
import { isSafeExternalUrl } from "@/lib/security/safe-url";
import { getEffectiveApplicationMethod } from "@/lib/student/application-workspace";

export const discoverSelect = {
  id: true,
  title: true,
  description: true,
  shortDescription: true,
  type: true,
  specialty: true,
  organization: { select: { name: true } },
  relationshipType: true,
  applicationMethod: true,
  officialSourceUrl: true,
  officialApplicationUrl: true,
  verificationStatus: true,
  lastVerifiedAt: true,
  availabilityStatus: true,
  opensAt: true,
  isRolling: true,
  location: true,
  remoteType: true,
  city: true,
  state: true,
  country: true,
  geographicScope: true,
  paidStatus: true,
  deadline: true,
  eligibilityRequirements: true,
  minimumAge: true,
  maximumAge: true,
  acceptedGradeLevels: true,
  requiredCertifications: true,
  scheduleRequirements: true,
  applicationInstructions: true,
  status: true,
} satisfies Prisma.OpportunitySelect;

type RecordForDiscovery = Prisma.OpportunityGetPayload<{
  select: typeof discoverSelect;
}>;

function secureLink(url: string | null) {
  return url && /^https:\/\//i.test(url) && isSafeExternalUrl(url) ? url : null;
}

/**
 * Derive profile-dependent fields on the server. Only the match category
 * crosses the client boundary, never the profile or private match reasons.
 */
export function toListing(
  record: RecordForDiscovery,
  student: EligibilityStudent,
  now: Date,
) {
  const method = getEffectiveApplicationMethod(
    record.relationshipType,
    record.applicationMethod,
  );
  const applicationUrl = secureLink(record.officialApplicationUrl);
  const sourceUrl = secureLink(record.officialSourceUrl);
  const accepting = isOpportunitySubmittable(record, now);
  const { category } = evaluateOpportunityEligibility({
    student,
    opportunity: record,
    now,
  });

  return {
    id: record.id,
    title: record.title,
    organization: record.organization.name,
    type: record.type,
    specialty: record.specialty?.trim() || "",
    description: record.description,
    summary:
      record.shortDescription === record.description
        ? null
        : record.shortDescription,
    requirements: record.eligibilityRequirements,
    grades: record.acceptedGradeLevels,
    minimumAge: record.minimumAge,
    maximumAge: record.maximumAge,
    location:
      record.location?.trim() ||
      [record.city, record.state, record.country].filter(Boolean).join(", "),
    remoteType: record.remoteType?.trim() || "",
    paidStatus: record.paidStatus?.trim() || "",
    availabilityStatus: record.availabilityStatus,
    applicationMethod: method,
    eligibility: category,
    verified: record.verificationStatus === "VERIFIED",
    reviewedAt: record.lastVerifiedAt?.getTime() ?? null,
    deadline: record.deadline?.getTime() ?? null,
    rolling: record.isRolling || record.availabilityStatus === "ROLLING",
    opening: getOpportunityOpening(record, now),
    accepting,
    instructions: record.applicationInstructions,
    external:
      method === "EXTERNAL_PORTAL" && accepting
        ? applicationUrl || sourceUrl
        : null,
    officialApplication: Boolean(applicationUrl),
  };
}

export type DiscoverListing = ReturnType<typeof toListing>;
