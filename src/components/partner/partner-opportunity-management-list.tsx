import { Archive, CheckCircle2, Send, XCircle } from "lucide-react";
import {
  archivePartnerOpportunity,
  closePartnerOpportunity,
  submitPartnerOpportunityForApproval,
} from "@/app/dashboard/partner/opportunities/actions";
import {
  ListingAction,
  ListingTable,
} from "@/components/dashboard/listing-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import type { PartnerOpportunityListItem } from "./partner-opportunity-list";

export function PartnerOpportunityManagementList({
  opportunities,
  redirectTo,
}: {
  opportunities: PartnerOpportunityListItem[];
  redirectTo: string;
}) {
  if (opportunities.length === 0) {
    return (
      <EmptyState
        description="Try another status or create a draft for one of your linked organizations."
        icon={CheckCircle2}
        title="No opportunities to show"
      />
    );
  }

  return (
    <ListingTable
      role="partner"
      listings={opportunities}
      actions={({ id, status, title, organization }) => (
        <>
          <ListingAction
            action={submitPartnerOpportunityForApproval}
            disabled={status !== "DRAFT" && status !== "REJECTED"}
            icon={Send}
            label="Submit for approval"
            explanation="FP will review this draft. You can edit it again if it returns for changes."
            opportunityId={id}
            title={`${title} · ${organization.name}`}
            redirectTo={redirectTo}
          />
          <ListingAction
            action={archivePartnerOpportunity}
            disabled={status !== "PUBLISHED"}
            icon={Archive}
            label="Archive opportunity"
            explanation="Move this listing to the archive and remove it from the directory. Existing applications stay on file. Contact FP to restore it."
            opportunityId={id}
            title={`${title} · ${organization.name}`}
            redirectTo={redirectTo}
          />
          <ListingAction
            action={closePartnerOpportunity}
            disabled={status !== "PUBLISHED"}
            icon={XCircle}
            label="Close opportunity"
            explanation="Mark this listing closed to new applicants. It leaves the directory. Existing applications stay on file. Contact FP to reopen it."
            opportunityId={id}
            title={`${title} · ${organization.name}`}
            redirectTo={redirectTo}
          />
        </>
      )}
    />
  );
}
