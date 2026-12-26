import { getPartnerOpportunityVolume } from "@/lib/analytics/opportunity-volume";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { getPageParam, getTotalPages, buildPageHref } from "@/lib/pagination";
import { redirect } from "next/navigation";
import { submittedApplicationScope } from "@/lib/applications/submission";
import {
  StatusBreakdown,
  countRows,
  type StatusCounts,
} from "@/components/dashboard/overview";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { BarChart3, BriefcaseBusiness, ClipboardCheck } from "lucide-react";

import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { prisma } from "@/lib/db/prisma";
import { getCurrentPartnerContext } from "@/lib/partner/context";

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default async function PartnerAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const context = await getCurrentPartnerContext();
  const { organizationIds, primaryOrganization } = context;

  if (organizationIds.length === 0 || !primaryOrganization) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <DashboardHeading title="Partner Analytics" />
        <EmptyState
          description="Analytics are available after your partner account is linked to at least one organization."
          icon={BriefcaseBusiness}
          title="Organization not connected"
          action={{ label: "Contact support", href: "/dashboard/support" }}
        />
      </div>
    );
  }

  const page = getPageParam((await searchParams).page);
  const pathname = "/dashboard/partner/analytics";
  const [
    opportunityStatusCounts,
    applicantStatusCounts,
    applicationsPerOpportunity,
  ] = await Promise.all([
    prisma.opportunity.groupBy({
      by: ["status"],
      where: {
        visibility: "PUBLIC_DIRECTORY",
        organizationId: {
          in: organizationIds,
        },
        organization: {
          isSystemPlaceholder: false,
        },
      },
      _count: {
        _all: true,
      },
    }),
    prisma.application.groupBy({
      by: ["status"],
      where: {
        ...submittedApplicationScope,
        opportunity: {
          visibility: "PUBLIC_DIRECTORY",
          organizationId: {
            in: organizationIds,
          },
          organization: {
            isSystemPlaceholder: false,
          },
        },
      },
      _count: {
        _all: true,
      },
    }),
    getPartnerOpportunityVolume(organizationIds, page),
  ]);
  const opportunityCount = countRows(opportunityStatusCounts);
  const applicationCount = countRows(applicantStatusCounts);
  const publishedCount = countRows(opportunityStatusCounts, "PUBLISHED");
  const totalPages = getTotalPages(opportunityCount);
  if (page > totalPages)
    redirect(buildPageHref({ pathname, page: totalPages, searchParams: {} }));
  const draftCount = countRows(opportunityStatusCounts, "DRAFT");
  const pendingCount = countRows(opportunityStatusCounts, "PENDING_APPROVAL");
  const interviewCount = countRows(applicantStatusCounts, "INTERVIEW");
  const acceptedCount = countRows(applicantStatusCounts, "ACCEPTED");
  const rejectedCount = countRows(applicantStatusCounts, "REJECTED");

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Organization activity"
        title="Partner Analytics"
        description="Review opportunity volume, applicant status mix, and application counts for your linked partner organizations only."
      />

      <StatGroup>
        <StatCard
          helper="All opportunities across your linked organizations."
          label="Opportunities"
          value={opportunityCount.toString()}
        />
        <StatCard
          helper="Applications attached to your opportunities."
          label="Applications"
          value={applicationCount.toString()}
        />
        <StatCard
          helper={`${draftCount} draft and ${pendingCount} pending approval.`}
          label="Published"
          value={publishedCount.toString()}
        />
        <StatCard
          helper={`${interviewCount} interview, ${acceptedCount} accepted, ${rejectedCount} rejected.`}
          label="Accepted"
          value={acceptedCount.toString()}
        />
      </StatGroup>

      <section className="grid items-start gap-4 lg:grid-cols-2">
        <BreakdownPanel
          icon={BriefcaseBusiness}
          items={opportunityStatusCounts}
          title="Opportunities by status"
        />
        <BreakdownPanel
          icon={ClipboardCheck}
          items={applicantStatusCounts}
          title="Applicants by status"
        />
      </section>

      <section className="workspace-panel">
        <h2 className="workspace-title">Applications per opportunity</h2>
        {applicationsPerOpportunity.length > 0 ? (
          <div className="mt-5 divide-y divide-border">
            {applicationsPerOpportunity.map((opportunity) => (
              <div
                className="flex items-center justify-between gap-4 py-3"
                key={opportunity.id}
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {opportunity.title}
                  </p>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">
                    {opportunity.organizationName} |{" "}
                    {formatEnumLabel(opportunity.status)}
                  </p>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {opportunity.applications}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-5 text-sm leading-6 text-muted-foreground">
            Opportunity application counts will appear after opportunities are
            created.
          </p>
        )}
        <PaginationControls
          page={page}
          pathname={pathname}
          searchParams={{}}
          totalCount={opportunityCount}
          totalPages={totalPages}
        />
      </section>
    </div>
  );
}

function BreakdownPanel({
  icon: Icon,
  items,
  title,
}: {
  icon: typeof BarChart3;
  items: StatusCounts;
  title: string;
}) {
  return (
    <article className="workspace-panel">
      <div className="flex items-center justify-between gap-4">
        <h2 className="workspace-title">{title}</h2>
        <Icon aria-hidden="true" className="h-5 w-5 text-primary" />
      </div>
      <StatusBreakdown items={items} />
    </article>
  );
}
