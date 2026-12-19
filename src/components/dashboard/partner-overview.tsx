import type { ReactNode } from "react";
import { BarChart3, Handshake, LifeBuoy, Plus, Rocket } from "lucide-react";
import Link from "next/link";

import { DashboardHeading } from "./dashboard-heading";
import { countRows, QuickLinks, type StatusCounts } from "./overview";
import { StatCard, StatGroup } from "./stat-card";
import {
  PartnerOpportunityList,
  type PartnerOpportunityListItem,
} from "@/components/partner/partner-opportunity-list";

export function PartnerOverview({
  organizationName,
  opportunities,
  statuses,
  applicationCount,
  notice,
  children,
}: {
  organizationName: string | null;
  opportunities: PartnerOpportunityListItem[];
  statuses: StatusCounts | null;
  applicationCount: number | null;
  notice?: ReactNode;
  children?: ReactNode;
}) {
  const total = (...states: string[]) =>
    statuses
      ? countRows(statuses, ...states).toLocaleString("en-US")
      : "Unavailable";

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow={organizationName || "Organization workspace"}
        title="Partner Dashboard"
      >
        <Link
          className="workspace-secondary"
          href="/dashboard/partner/applicants"
          prefetch={false}
        >
          Review applicants
        </Link>
        <Link
          className="workspace-action"
          href="/dashboard/partner/opportunities/new"
          prefetch={false}
        >
          <Plus aria-hidden size={17} /> New opportunity
        </Link>
      </DashboardHeading>
      <StatGroup label="Activity across your organizations">
        <StatCard
          label="Opportunities"
          value={total()}
          helper="All linked organizations"
          href="/dashboard/partner/opportunities"
        />
        <StatCard
          label="Published"
          value={total("PUBLISHED")}
          helper="Published listings"
          href="/dashboard/partner/opportunities?status=PUBLISHED"
        />
        <StatCard
          label="Closed"
          value={total("CLOSED")}
          helper="Closed listings"
          href="/dashboard/partner/opportunities?status=CLOSED"
        />
        <StatCard
          label="Applications"
          value={
            applicationCount !== null
              ? applicationCount.toLocaleString("en-US")
              : "Unavailable"
          }
          helper="Across all listings"
          href="/dashboard/partner/applicants"
        />
      </StatGroup>
      {notice}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h2 className="workspace-title">Recent opportunities</h2>
          <Link
            className="py-3 text-sm font-semibold text-primary hover:underline"
            href="/dashboard/partner/opportunities"
            prefetch={false}
          >
            Manage all listings
          </Link>
        </div>
        <PartnerOpportunityList opportunities={opportunities} />
      </section>
      <QuickLinks
        title="Partner resources"
        items={[
          {
            label: "Analytics",
            href: "/dashboard/partner/analytics",
            icon: BarChart3,
          },
          {
            label: "Partner success",
            href: "/dashboard/partner/success",
            icon: Handshake,
          },
          {
            label: "Beta guide",
            href: "/dashboard/partner/beta",
            icon: Rocket,
          },
          { label: "Support", href: "/dashboard/support", icon: LifeBuoy },
        ]}
      />
      {children}
    </div>
  );
}
