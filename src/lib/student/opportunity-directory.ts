import type { Prisma } from "@/generated/prisma/client";

// Keep the personalized evaluator on the same input set in list, saved,
// and swipe views. Do not select private notes or full organization records.
export const eligibilitySelect = {
  type: true,
  specialty: true,
  availabilityStatus: true,
  deadline: true,
  endsAt: true,
  minimumAge: true,
  maximumAge: true,
  acceptedGradeLevels: true,
  minimumGpa: true,
  residencyRequirement: true,
  citizenshipRequirement: true,
  requiredExperience: true,
  parentPermissionRequired: true,
  workAuthorizationRequired: true,
  eligibilityUnknowns: true,
  requiredCertifications: true,
  city: true,
  state: true,
  country: true,
  geographicScope: true,
  scheduleRequirements: true,
} satisfies Prisma.OpportunitySelect;

export const summarySelect = {
  ...eligibilitySelect,
  id: true,
  title: true,
  location: true,
  remoteType: true,
  paidStatus: true,
  opensAt: true,
  isRolling: true,
  relationshipType: true,
  organization: { select: { name: true } },
} satisfies Prisma.OpportunitySelect;

// The reader scores a bounded page using the description and requirements,
// then sends only the summary to the card.
export const directorySelect = {
  ...summarySelect,
  description: true,
  shortDescription: true,
  capacity: true,
  eligibilityRequirements: true,
  applicationMethod: true,
  publishedAt: true,
  createdAt: true,
} satisfies Prisma.OpportunitySelect;
