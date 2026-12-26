import { submittedApplicationScope } from "@/lib/applications/submission";
import { PartnerOverview } from "@/components/dashboard/partner-overview";
import type { StatusCounts } from "@/components/dashboard/overview";
import { PartnerWelcome } from "@/components/dashboard/welcome";
import { PartnerDashboardSummary } from "@/components/partner/partner-dashboard-summary";
import { prisma } from "@/lib/db/prisma";
import { getCurrentPartnerContext } from "@/lib/partner/context";
import { loadOptionalWorkflowData } from "@/lib/reliability/workflow-errors";

export default async function PartnerDashboardPage() {
  const context = await getCurrentPartnerContext();
  const { organizationIds, primaryOrganization } = context;
  if (organizationIds.length === 0 || !primaryOrganization)
    return <PartnerWelcome />;

  const where = {
    visibility: "PUBLIC_DIRECTORY" as const,
    organizationId: { in: organizationIds },
    organization: { isSystemPlaceholder: false },
  };
  const loadStatuses = () =>
    prisma.opportunity.groupBy({
      by: ["status"],
      where,
      _count: { _all: true },
    });
  const logContext = { route: "/dashboard/partner", userId: context.user.id };
  const [opportunities, listings, applications] = await Promise.all([
    prisma.opportunity.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        id: true,
        title: true,
        type: true,
        status: true,
        deadline: true,
        capacity: true,
        updatedAt: true,
        organization: { select: { name: true } },
        _count: {
          select: { applications: { where: submittedApplicationScope } },
        },
      },
    }),
    loadOptionalWorkflowData<StatusCounts>({
      ...logContext,
      action: "load_partner_opportunity_statuses",
      fallback: [],
      load: loadStatuses,
    }),
    loadOptionalWorkflowData({
      ...logContext,
      action: "load_partner_total_applications",
      fallback: 0,
      load: () =>
        prisma.application.count({
          where: { ...submittedApplicationScope, opportunity: where },
        }),
    }),
  ]);
  const summary = (
    <PartnerDashboardSummary
      organization={primaryOrganization}
      organizationCount={organizationIds.length}
    />
  );
  const verified = primaryOrganization.verificationStatus === "VERIFIED";
  return (
    <PartnerOverview
      organizationName={primaryOrganization.name}
      verificationStatus={primaryOrganization.verificationStatus}
      opportunities={opportunities}
      statuses={listings.available ? listings.value : null}
      applicationCount={applications.available ? applications.value : null}
      notice={!verified && summary}
    >
      {verified && summary}
    </PartnerOverview>
  );
}
