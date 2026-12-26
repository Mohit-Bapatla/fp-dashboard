import {
  Archive,
  CheckCircle2,
  ExternalLink,
  Search,
  XCircle,
} from "lucide-react";
import Link from "next/link";

import {
  archiveOpportunity,
  closeOpportunity,
  publishOpportunity,
} from "@/app/dashboard/admin/opportunities/actions";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  ListingAction,
  ListingTable,
  type DashboardListing,
} from "@/components/dashboard/listing-table";

export function OpportunityList({
  opportunities,
  redirectTo,
}: {
  opportunities: DashboardListing[];
  redirectTo: string;
}) {
  if (opportunities.length === 0) {
    return (
      <EmptyState
        action={{
          label: "New opportunity",
          href: "/dashboard/admin/opportunities/new",
        }}
        description="Create an opportunity or clear the filters to see more listings."
        icon={Search}
        title="No opportunities found"
      />
    );
  }

  return (
    <ListingTable
      role="admin"
      listings={opportunities}
      actions={({ id, status, title, organization }) => (
        <>
          {status === "PUBLISHED" ? (
            <Link href={`/opportunities/${id}`} prefetch={false}>
              <ExternalLink aria-hidden size={16} /> View public preview
            </Link>
          ) : (
            <p className="px-2.5 py-1 text-xs text-muted-foreground">
              Hidden from students
            </p>
          )}
          <ListingAction
            action={publishOpportunity}
            disabled={status === "PUBLISHED"}
            icon={CheckCircle2}
            label="Publish opportunity"
            explanation="This sets the listing to Published if it passes the publication checks. The organization’s members receive a status update."
            opportunityId={id}
            title={`${title} · ${organization.name}`}
            redirectTo={redirectTo}
          />
          <ListingAction
            action={archiveOpportunity}
            disabled={status === "ARCHIVED"}
            icon={Archive}
            label="Archive opportunity"
            explanation="Hide this listing from the directory and archive its verification. Existing applications stay on file. Verify it again before republishing."
            opportunityId={id}
            title={`${title} · ${organization.name}`}
            redirectTo={redirectTo}
          />
          <ListingAction
            action={closeOpportunity}
            disabled={status === "CLOSED"}
            icon={XCircle}
            label="Close opportunity"
            explanation="Mark this listing closed and hide it from the directory. Verification and existing applications stay on file. Review availability before reopening."
            opportunityId={id}
            title={`${title} · ${organization.name}`}
            redirectTo={redirectTo}
          />
        </>
      )}
    />
  );
}
