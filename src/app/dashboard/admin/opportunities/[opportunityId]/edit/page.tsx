import { getOrganizationChoices } from "@/lib/dashboard/catalog-choices";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { notFound } from "next/navigation";

import { OpportunityForm } from "@/components/admin/opportunity-form";
import { assertAdminAccess } from "@/lib/admin/authorization";
import type { OpportunityFormValues } from "@/lib/admin/opportunity-validation";
import { prisma } from "@/lib/db/prisma";

type EditAdminOpportunityPageProps = {
  params: Promise<{
    opportunityId: string;
  }>;
};

function formatDateInput(value: Date | null) {
  if (!value) {
    return "";
  }

  return value.toISOString().slice(0, 10);
}

export default async function EditAdminOpportunityPage({
  params,
}: EditAdminOpportunityPageProps) {
  await assertAdminAccess();

  const { opportunityId } = await params;
  const [opportunity, organizations] = await Promise.all([
    prisma.opportunity.findFirst({
      where: {
        id: opportunityId,
        organization: { isSystemPlaceholder: false },
        visibility: "PUBLIC_DIRECTORY",
      },
      select: {
        id: true,
        organizationId: true,
        organization: { select: { name: true } },
        title: true,
        description: true,
        type: true,
        specialty: true,
        location: true,
        remoteType: true,
        paidStatus: true,
        deadline: true,
        capacity: true,
        eligibilityRequirements: true,
        requiredDocuments: true,
        applicationInstructions: true,
        status: true,
        relationshipType: true,
        applicationMethod: true,
        officialSourceUrl: true,
        officialApplicationUrl: true,
        verificationStatus: true,
        lastVerifiedAt: true,
        nextVerificationAt: true,
        availabilityStatus: true,
        opensAt: true,
        startsAt: true,
        endsAt: true,
        city: true,
        state: true,
        country: true,
        minimumAge: true,
        maximumAge: true,
        acceptedGradeLevels: true,
        requiredCertifications: true,
      },
    }),
    getOrganizationChoices(false),
  ]);

  if (!opportunity) {
    notFound();
  }

  const initialValues: OpportunityFormValues = {
    opportunityId: opportunity.id,
    organizationId: opportunity.organizationId,
    title: opportunity.title,
    description: opportunity.description ?? "",
    type: opportunity.type,
    specialty: opportunity.specialty ?? "",
    location: opportunity.location ?? "",
    remoteType: opportunity.remoteType ?? "",
    paidStatus: opportunity.paidStatus ?? "",
    deadline: formatDateInput(opportunity.deadline),
    capacity: opportunity.capacity?.toString() ?? "",
    eligibilityRequirements: opportunity.eligibilityRequirements ?? "",
    requiredDocuments: opportunity.requiredDocuments.join("\n"),
    applicationInstructions: opportunity.applicationInstructions ?? "",
    status: opportunity.status,
    relationshipType: opportunity.relationshipType,
    applicationMethod: opportunity.applicationMethod,
    officialSourceUrl: opportunity.officialSourceUrl ?? "",
    officialApplicationUrl: opportunity.officialApplicationUrl ?? "",
    verificationStatus: opportunity.verificationStatus,
    lastVerifiedAt: formatDateInput(opportunity.lastVerifiedAt),
    nextVerificationAt: formatDateInput(opportunity.nextVerificationAt),
    availabilityStatus: opportunity.availabilityStatus,
    opensAt: formatDateInput(opportunity.opensAt),
    startsAt: formatDateInput(opportunity.startsAt),
    endsAt: formatDateInput(opportunity.endsAt),
    city: opportunity.city ?? "",
    state: opportunity.state ?? "",
    country: opportunity.country ?? "",
    minimumAge: opportunity.minimumAge?.toString() ?? "",
    maximumAge: opportunity.maximumAge?.toString() ?? "",
    acceptedGradeLevels: opportunity.acceptedGradeLevels.join(", "),
    requiredCertifications: opportunity.requiredCertifications.join(", "),
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Admin management"
        title="Edit Opportunity"
        description="Update listing details, partner ownership, and publication state."
      />

      <OpportunityForm
        currentPath={`/dashboard/admin/opportunities/${opportunity.id}/edit`}
        initialValues={initialValues}
        organizations={{
          ...organizations,
          selected: {
            id: opportunity.organizationId,
            label: opportunity.organization.name,
          },
        }}
      />
    </div>
  );
}
