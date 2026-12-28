import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { OpportunityForm } from "@/components/admin/opportunity-form";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { emptyOpportunityFormValues } from "@/lib/admin/opportunity-validation";
import { getOrganizationChoices } from "@/lib/dashboard/catalog-choices";

export default async function NewAdminOpportunityPage() {
  await assertAdminAccess();

  const organizations = await getOrganizationChoices(false);

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Admin management"
        title="New Opportunity"
        description="Add an admin-managed opportunity and connect it to a partner organization before publishing."
      />

      <OpportunityForm
        currentPath="/dashboard/admin/opportunities/new"
        initialValues={emptyOpportunityFormValues}
        organizations={organizations}
      />
    </div>
  );
}
