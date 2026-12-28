import {
  BarChart3,
  Building2,
  ClipboardCheck,
  DatabaseZap,
  FileClock,
  FileUp,
  LifeBuoy,
  Medal,
  Plus,
  Rocket,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";
import Link from "next/link";
import { DashboardHeading } from "./dashboard-heading";
import {
  ActivityList,
  OverviewPanel,
  QueueList,
  QuickLinks,
  StatusBreakdown,
  countRows,
  type StatusCounts,
} from "./overview";
import { StatCard, StatGroup } from "./stat-card";
import type { ComponentProps } from "react";

type Activity = ComponentProps<typeof ActivityList>["items"];
export type AdminOverviewProps = {
  students: number;
  activeStudents: number;
  partners: number;
  unverifiedPartners: number;
  pendingCertificates: number;
  opportunities: StatusCounts;
  applications: StatusCounts;
  placements: StatusCounts;
  submissions: { current: number; previous: number };
  recentPartners: Activity;
  recentApplications: Activity;
  recentOpportunities: Activity;
};

export function AdminOverview({
  students,
  activeStudents,
  partners,
  unverifiedPartners,
  pendingCertificates,
  opportunities,
  applications,
  placements,
  recentPartners,
  submissions,
  recentApplications,
  recentOpportunities,
}: AdminOverviewProps) {
  const awaitingReview = countRows(applications, "SUBMITTED", "UNDER_REVIEW");
  const pending = countRows(opportunities, "PENDING_APPROVAL");
  const openPlacements =
    countRows(placements) - countRows(placements, "PLACED", "CLOSED");
  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading eyebrow="Platform overview" title="Admin Dashboard">
        <Link
          className="workspace-secondary"
          href="/dashboard/admin/applications"
          prefetch={false}
        >
          Review applications
        </Link>
        <Link
          className="workspace-action"
          href="/dashboard/admin/opportunities/new"
          prefetch={false}
        >
          <Plus aria-hidden size={17} /> New opportunity
        </Link>
      </DashboardHeading>

      <StatGroup label="Platform activity">
        <StatCard
          label="Students"
          value={students.toLocaleString("en-US")}
          helper={`${activeStudents} active in the last 30 days`}
          href="/dashboard/admin/students"
        />
        <StatCard
          label="Partners"
          value={partners.toLocaleString("en-US")}
          helper={`${partners - unverifiedPartners} verified`}
          href="/dashboard/admin/partners"
        />
        <StatCard
          label="Published"
          value={countRows(opportunities, "PUBLISHED").toLocaleString("en-US")}
          helper={`Of ${countRows(opportunities)} directory listings`}
          href="/dashboard/admin/opportunities"
        />
        <StatCard
          label="Applications"
          value={countRows(applications).toLocaleString("en-US")}
          helper={`${awaitingReview} awaiting a decision`}
          href="/dashboard/admin/applications"
        />
      </StatGroup>
      <div className="grid gap-5 lg:grid-cols-2">
        <OverviewPanel title="Needs attention">
          <QueueList
            items={[
              {
                label: "Submitted applications",
                count: countRows(applications, "SUBMITTED"),
                icon: ClipboardCheck,
                href: "/dashboard/admin/applications?status=SUBMITTED",
              },
              {
                label: "Applications in review",
                count: countRows(applications, "UNDER_REVIEW"),
                icon: FileClock,
                href: "/dashboard/admin/applications?status=UNDER_REVIEW",
              },
              {
                label: "Listings awaiting approval",
                count: pending,
                icon: ShieldCheck,
                href: "/dashboard/admin/moderation#listings",
              },
              {
                label: "Unverified partners",
                count: unverifiedPartners,
                icon: Building2,
                href: "/dashboard/admin/moderation#partners",
              },
              {
                label: "Pending certificates",
                count: pendingCertificates,
                icon: Medal,
                href: "/dashboard/admin/service-hours?certificate=PENDING_APPROVAL",
              },
            ]}
          />
          {submissions.previous > 0 && (
            <p className="mt-3 border-t border-border pt-3 text-sm text-muted-foreground">
              <strong className="text-foreground">
                {submissions.current.toLocaleString("en-US")} submitted
              </strong>{" "}
              in the past 7 days, compared with{" "}
              {submissions.previous.toLocaleString("en-US")} the previous week.
            </p>
          )}
        </OverviewPanel>
        <div className="space-y-5">
          <OverviewPanel
            title="Listing status"
            href="/dashboard/admin/opportunities"
            action="Manage"
          >
            <StatusBreakdown
              items={opportunities}
              empty="Create a directory listing to start tracking publication status."
            />
          </OverviewPanel>
          <OverviewPanel
            title="Placements"
            href="/dashboard/admin/placement-requests"
            action="Open queue"
          >
            <p className="mt-3 text-sm text-muted-foreground">
              <strong className="font-semibold text-foreground">
                {openPlacements} open
              </strong>{" "}
              · {countRows(placements)} total requests
            </p>
            <StatusBreakdown
              items={placements}
              empty="New requests from students will appear here."
            />
          </OverviewPanel>
        </div>
      </div>

      <QuickLinks
        title="Platform tools"
        items={[
          { label: "Users", href: "/dashboard/admin/users", icon: Users },
          {
            label: "Analytics",
            href: "/dashboard/admin/analytics",
            icon: BarChart3,
          },
          { label: "Impact", href: "/dashboard/admin/impact", icon: Target },
          {
            label: "Imports",
            href: "/dashboard/admin/data-imports",
            icon: FileUp,
          },
          {
            label: "Data quality",
            href: "/dashboard/admin/data-quality",
            icon: DatabaseZap,
          },
          {
            label: "Launch checklist",
            href: "/dashboard/admin/launch",
            icon: Rocket,
          },
          { label: "Support", href: "/dashboard/support", icon: LifeBuoy },
        ]}
      />
      <div className="grid items-start gap-5 xl:grid-cols-3">
        <OverviewPanel
          title="Recent applications"
          href="/dashboard/admin/applications"
        >
          <ActivityList
            items={recentApplications}
            empty="No applications for directory listings yet."
          />
        </OverviewPanel>
        <OverviewPanel title="Recent partners" href="/dashboard/admin/partners">
          <ActivityList
            items={recentPartners}
            empty="No partner organizations yet."
          />
        </OverviewPanel>
        <OverviewPanel
          title="Recent opportunities"
          href="/dashboard/admin/opportunities"
        >
          <ActivityList
            items={recentOpportunities}
            empty="No directory listings yet."
          />
        </OverviewPanel>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Active students have at least one recorded account action or
        recommendation event in the past 30 days. Publication counts include all
        directory listings marked published, even if they are closed to
        applicants.
      </p>
    </div>
  );
}
