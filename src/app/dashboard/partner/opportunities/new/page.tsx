import { getPartnerOrganizationChoices } from "@/lib/dashboard/catalog-choices";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { Building2 } from "lucide-react";

import { EmptyState } from "@/components/dashboard/empty-state";
import { PartnerOpportunityForm } from "@/components/partner/partner-opportunity-form";
import { getCurrentPartnerContext } from "@/lib/partner/context";
import { emptyPartnerOpportunityFormValues } from "@/lib/partner/opportunity-validation";

export default async function NewPartnerOpportunityPage() {
  const context = await getCurrentPartnerContext();
  const organizations = await getPartnerOrganizationChoices(context.user.id);
  const primary = organizations.items[0];

  if (!primary) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <DashboardHeading title="New Opportunity" />
        <EmptyState
          description="Your account is not linked to a partner organization yet. A Future Physicians administrator must connect your account before you can create opportunities."
          icon={Building2}
          title="Organization not connected"
          action={{ label: "Contact support", href: "/dashboard/support" }}
        />
      </div>
    );
  }

  const initialValues = {
    ...emptyPartnerOpportunityFormValues,
    organizationId: primary.id,
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="New Opportunity"
        description="Create a draft opportunity for one of your linked organizations. You can submit it for admin approval when it is ready."
      />

      <PartnerOpportunityForm
        key={context.user.id}
        canEdit
        initialValues={initialValues}
        organizations={{ ...organizations, selected: primary }}
        statusLabel="Draft"
      />
    </div>
  );
}
