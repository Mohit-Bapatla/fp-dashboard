import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { BriefcaseBusiness } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { prisma } from "@/lib/db/prisma";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

export default async function StaffOpportunitiesPage() {
  await assertPlacementQueueAccess();
  const [total, published, pending] = await Promise.all([
    prisma.opportunity.count({
      where: {
        organization: { isSystemPlaceholder: false },
        visibility: "PUBLIC_DIRECTORY",
      },
    }),
    prisma.opportunity.count({
      where: {
        organization: { isSystemPlaceholder: false },
        status: "PUBLISHED",
        visibility: "PUBLIC_DIRECTORY",
      },
    }),
    prisma.opportunity.count({
      where: {
        organization: { isSystemPlaceholder: false },
        status: "PENDING_APPROVAL",
        visibility: "PUBLIC_DIRECTORY",
      },
    }),
  ]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Opportunity operations"
        title="Opportunities"
        description="Staff can monitor opportunity inventory here and use admin review pages for publishing workflows."
      />

      <StatGroup>
        <StatCard
          helper="All opportunity records."
          label="Total"
          value={total.toString()}
        />
        <StatCard
          helper="Visible to students."
          label="Published"
          value={published.toString()}
        />
        <StatCard
          helper="Waiting for review."
          label="Pending"
          value={pending.toString()}
        />
      </StatGroup>

      <EmptyState
        description="Detailed staff opportunity management is handled through partner and admin workflows. Use the admin opportunity queue if you have admin access."
        icon={BriefcaseBusiness}
        title="No separate staff queue"
      />
      <Link
        prefetch={false}
        className="workspace-secondary"
        href="/dashboard/staff/partners"
      >
        Review partner records
      </Link>
    </div>
  );
}
