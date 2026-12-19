import { redirect } from "next/navigation";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { countRows } from "@/components/dashboard/overview";
import {
  getPageParam,
  getPagination,
  getTotalPages,
  buildPageHref,
} from "@/lib/pagination";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { Building2, Plus } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { PartnerOpportunityManagementList } from "@/components/partner/partner-opportunity-management-list";
import type { OpportunityStatus } from "@/generated/prisma/enums";
import { getCurrentPartnerContext } from "@/lib/partner/context";
import { prisma } from "@/lib/db/prisma";

type PartnerOpportunitiesPageProps = {
  searchParams: Promise<{
    status?: string;
    page?: string;
    error?: string;
  }>;
};

const statusOptions = [
  "DRAFT",
  "PENDING_APPROVAL",
  "PUBLISHED",
  "REJECTED",
  "CLOSED",
  "ARCHIVED",
] as const satisfies readonly OpportunityStatus[];

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getStatusFilter(value: string | undefined) {
  return value && statusOptions.includes(value as OpportunityStatus)
    ? (value as OpportunityStatus)
    : "";
}

export default async function PartnerOpportunitiesPage({
  searchParams,
}: PartnerOpportunitiesPageProps) {
  const context = await getCurrentPartnerContext();
  const params = await searchParams;
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  const pathname = "/dashboard/partner/opportunities";
  const status = getStatusFilter(params.status);
  const { organizationIds } = context;

  if (organizationIds.length === 0) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <DashboardHeading title="Opportunities" />
        <EmptyState
          description="Your account is not linked to a partner organization yet. A Future Physicians administrator must connect your account before you can create opportunities."
          icon={Building2}
          title="Organization not connected"
          action={{ label: "Contact support", href: "/dashboard/support" }}
        />
      </div>
    );
  }

  const directory = {
    visibility: "PUBLIC_DIRECTORY" as const,
    organizationId: {
      in: organizationIds,
    },
    organization: {
      isSystemPlaceholder: false,
    },
  };
  const where = { ...directory, ...(status ? { status } : {}) };
  const filters = {
    ...(status ? { status } : {}),
  };
  if (
    !Number.isSafeInteger(pagination.skip) ||
    pagination.skip > 2_147_483_647
  ) {
    redirect(buildPageHref({ page: 1, pathname, searchParams: filters }));
  }
  const [opportunities, statuses, filteredCount] = await Promise.all([
    prisma.opportunity.findMany({
      where,
      skip: pagination.skip,
      take: pagination.take,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      select: {
        id: true,
        title: true,
        type: true,
        status: true,
        specialty: true,
        location: true,
        deadline: true,
        capacity: true,
        updatedAt: true,
        organization: {
          select: {
            name: true,
          },
        },
        _count: {
          select: {
            applications: true,
          },
        },
      },
    }),
    prisma.opportunity.groupBy({
      by: ["status"],
      where: directory,
      _count: { _all: true },
    }),
    prisma.opportunity.count({ where }),
  ]);
  const totalPages = getTotalPages(filteredCount, pagination.pageSize);
  if (page > totalPages)
    redirect(
      buildPageHref({ page: totalPages, pathname, searchParams: filters }),
    );
  const redirectTo = buildPageHref({ page, pathname, searchParams: filters });
  const totalCount = countRows(statuses);
  const publishedCount = countRows(statuses, "PUBLISHED");
  const draftCount = countRows(statuses, "DRAFT");
  const pendingCount = countRows(statuses, "PENDING_APPROVAL");

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="Opportunity Posting"
        description="Create drafts for your linked organization and submit them for Future Physicians admin approval."
      >
        <Link
          prefetch={false}
          className="workspace-action"
          href="/dashboard/partner/opportunities/new"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          New opportunity
        </Link>
      </DashboardHeading>

      {typeof params.error === "string" && params.error && (
        <p
          role="alert"
          className="workspace-caution rounded-lg border p-4 text-sm"
        >
          {params.error}
        </p>
      )}
      <StatGroup>
        <StatCard
          helper="All linked organizations"
          label="Total"
          value={totalCount.toString()}
        />
        <StatCard
          helper="Still in preparation"
          label="Drafts"
          href={pathname + "?status=DRAFT"}
          value={draftCount.toString()}
        />
        <StatCard
          helper="Submitted opportunities waiting for admin approval."
          label="Pending approval"
          value={pendingCount.toString()}
        />
        <StatCard
          helper="Published opportunities visible to students."
          label="Published"
          href={pathname + "?status=PUBLISHED"}
          value={publishedCount.toString()}
        />
      </StatGroup>

      <section className="workspace-panel">
        <form className="workspace-filters">
          <label className="text-sm font-medium text-foreground">
            Status
            <select
              className="workspace-field mt-2"
              defaultValue={status}
              name="status"
            >
              <option value="">All statuses</option>
              {statusOptions.map((option) => (
                <option key={option} value={option}>
                  {formatEnumLabel(option)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-3">
            <button className="workspace-secondary" type="submit">
              Apply filter
            </button>
            <Link
              prefetch={false}
              className="workspace-secondary"
              href="/dashboard/partner/opportunities"
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      <PartnerOpportunityManagementList
        opportunities={opportunities}
        redirectTo={redirectTo}
      />
      <PaginationControls
        page={page}
        pathname={pathname}
        searchParams={filters}
        totalCount={filteredCount}
        totalPages={totalPages}
      />
    </div>
  );
}
