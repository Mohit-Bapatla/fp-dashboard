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
      actions={({ id, status, title }) => (
        <>
          <ListingAction
            action={submitPartnerOpportunityForApproval}
            disabled={status !== "DRAFT" && status !== "REJECTED"}
            icon={Send}
            label="Submit for approval"
            opportunityId={id}
            title={title}
            redirectTo={redirectTo}
          />
          <ListingAction
            action={archivePartnerOpportunity}
            disabled={status !== "PUBLISHED"}
            icon={Archive}
            label="Archive opportunity"
            opportunityId={id}
            title={title}
            redirectTo={redirectTo}
          />
          <ListingAction
            action={closePartnerOpportunity}
            disabled={status !== "PUBLISHED"}
            icon={XCircle}
            label="Close opportunity"
            opportunityId={id}
            title={title}
            redirectTo={redirectTo}
          />
        </>
      )}
    />
  );
}
