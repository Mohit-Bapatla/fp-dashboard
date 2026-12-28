import { SubmitAction } from "@/components/dashboard/submit-action";
import { partnerOpportunityWhere } from "@/lib/partner/membership";
import { getPartnerOrganizationChoices } from "@/lib/dashboard/catalog-choices";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { Archive, Send, XCircle } from "lucide-react";
import { notFound } from "next/navigation";

import {
  archivePartnerOpportunity,
  closePartnerOpportunity,
  submitPartnerOpportunityForApproval,
} from "@/app/dashboard/partner/opportunities/actions";
import { PartnerOpportunityForm } from "@/components/partner/partner-opportunity-form";
import type { PartnerOpportunityFormValues } from "@/lib/partner/opportunity-validation";
import { prisma } from "@/lib/db/prisma";
import { getCurrentPartnerContext } from "@/lib/partner/context";

type EditPartnerOpportunityPageProps = {
  searchParams: Promise<{ error?: string; saved?: string }>;
  params: Promise<{
    opportunityId: string;
  }>;
};

function formatDateInput(value: Date | null) {
  if (!value || !Number.isFinite(value.getTime())) {
    return "";
  }

  return value.toISOString().slice(0, 10);
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function StatusFormButton({
  action,
  children,
  icon: Icon,
  opportunityId,
  title,
}: {
  action: (formData: FormData) => void | Promise<void>;
  children: string;
  icon: typeof Send;
  opportunityId: string;
  title: string;
}) {
  return (
    <form action={action}>
      <input name="opportunityId" type="hidden" value={opportunityId} />
      <input
        name="redirectTo"
        type="hidden"
        value={`/dashboard/partner/opportunities/${opportunityId}/edit`}
      />
      <SubmitAction
        className="workspace-secondary"
        pendingLabel="Updating…"
        review={{
          heading:
            children === "Submit for approval"
              ? "Submit for approval?"
              : children + " this opportunity?",
          subject: title,
          explanation:
            children === "Submit for approval"
              ? "Only saved changes will be submitted for review."
              : undefined,
          confirm: children,
          destructive: children !== "Submit for approval",
        }}
      >
        <Icon aria-hidden="true" className="h-4 w-4" />
        {children}
      </SubmitAction>
    </form>
  );
}

export default async function EditPartnerOpportunityPage({
  params,
  searchParams,
}: EditPartnerOpportunityPageProps) {
  const context = await getCurrentPartnerContext();
  const { opportunityId } = await params;
  const { error, saved } = await searchParams;
  const opportunity = await prisma.opportunity.findFirst({
    where: {
      id: opportunityId,
      ...partnerOpportunityWhere(context.user.id),
    },
    select: {
      id: true,
      organizationId: true,
      title: true,
      description: true,
      type: true,
      specialty: true,
      status: true,
      location: true,
      remoteType: true,
      paidStatus: true,
      deadline: true,
      capacity: true,
      eligibilityRequirements: true,
      requiredDocuments: true,
      applicationInstructions: true,
    },
  });

  if (!opportunity) {
    notFound();
  }

  const organizations = await getPartnerOrganizationChoices(context.user.id, {
    selectedId: opportunity.organizationId,
  });
  if (!organizations.selected) notFound();
  const canEdit =
    opportunity.status === "DRAFT" || opportunity.status === "REJECTED";
  const canSubmit = canEdit;
  const canCloseOrArchive = opportunity.status === "PUBLISHED";
  const initialValues: PartnerOpportunityFormValues = {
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
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title={canEdit ? "Edit opportunity" : "Opportunity details"}
        description={
          canEdit
            ? "Save your changes before submitting the opportunity for review."
            : "This opportunity is read-only. You can edit drafts and rejected listings."
        }
      >
        {canSubmit ? (
          <StatusFormButton
            action={submitPartnerOpportunityForApproval}
            icon={Send}
            opportunityId={opportunity.id}
            title={opportunity.title}
          >
            Submit for approval
          </StatusFormButton>
        ) : null}
        {canCloseOrArchive ? (
          <>
            <StatusFormButton
              action={archivePartnerOpportunity}
              icon={Archive}
              opportunityId={opportunity.id}
              title={opportunity.title}
            >
              Archive
            </StatusFormButton>
            <StatusFormButton
              action={closePartnerOpportunity}
              icon={XCircle}
              opportunityId={opportunity.id}
              title={opportunity.title}
            >
              Close
            </StatusFormButton>
          </>
        ) : null}
      </DashboardHeading>
      {typeof error === "string" && error ? (
        <p
          role="alert"
          className="workspace-caution rounded-lg border p-4 text-sm"
        >
          {error}
        </p>
      ) : saved === "1" ? (
        <p
          className="workspace-positive rounded-lg border p-4 text-sm"
          role="status"
        >
          Opportunity saved.
        </p>
      ) : null}

      <PartnerOpportunityForm
        key={context.user.id}
        canEdit={canEdit}
        initialValues={initialValues}
        organizations={organizations}
        statusLabel={formatEnumLabel(opportunity.status)}
      />
    </div>
  );
}
