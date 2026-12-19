import { BriefcaseBusiness } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  ListingTable,
  type DashboardListing,
} from "@/components/dashboard/listing-table";

export type PartnerOpportunityListItem = DashboardListing & {
  _count: { applications: number };
};

export function PartnerOpportunityList({
  opportunities,
}: {
  opportunities: PartnerOpportunityListItem[];
}) {
  if (opportunities.length === 0) {
    return (
      <EmptyState
        action={{
          label: "Create a listing",
          href: "/dashboard/partner/opportunities/new",
        }}
        description="Create your first draft and submit it to Future Physicians for review."
        icon={BriefcaseBusiness}
        title="No organization opportunities yet"
      />
    );
  }
  return <ListingTable listings={opportunities} role="partner" />;
}
