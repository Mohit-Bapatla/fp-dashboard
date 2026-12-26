import { redirect } from "next/navigation";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { getAdminOpportunityPage } from "@/lib/admin/opportunity-page";
import { dashboardSearch, dashboardSearchLimit } from "@/lib/dashboard/search";
import {
  getPageParam,
  getPagination,
  getTotalPages,
  buildPageHref,
} from "@/lib/pagination";
import Link from "next/link";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { Plus } from "lucide-react";

import { OpportunityList } from "@/components/admin/opportunity-list";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import type {
  OpportunityStatus,
  OpportunityType,
} from "@/generated/prisma/enums";
import { assertAdminAccess } from "@/lib/admin/authorization";
import {
  opportunityStatusOptions,
  opportunityTypeOptions,
} from "@/lib/admin/opportunity-validation";

type AdminOpportunitiesPageProps = {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
    error?: string;
    type?: string;
  }>;
};

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getFilterValue<T extends string>(
  value: string | undefined,
  options: readonly T[],
) {
  return value && options.includes(value as T) ? (value as T) : "";
}

export default async function AdminOpportunitiesPage({
  searchParams,
}: AdminOpportunitiesPageProps) {
  await assertAdminAccess();

  const params = await searchParams;
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  const pathname = "/dashboard/admin/opportunities";
  const query = dashboardSearch(params.q);
  const status = getFilterValue<OpportunityStatus>(
    params.status,
    opportunityStatusOptions,
  );
  const type = getFilterValue<OpportunityType>(
    params.type,
    opportunityTypeOptions,
  );
  const filters = {
    ...(status ? { status } : {}),
    ...(type ? { type } : {}),
    ...(query ? { q: query } : {}),
  };
  const {
    opportunities,
    totalCount,
    filteredCount,
    publishedCount,
    draftCount,
    partnerCount,
  } = await getAdminOpportunityPage({ page, query, status, type });
  const totalPages = getTotalPages(filteredCount, pagination.pageSize);
  if (page > totalPages)
    redirect(
      buildPageHref({ page: totalPages, pathname, searchParams: filters }),
    );
  const redirectTo = buildPageHref({ page, pathname, searchParams: filters });
  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Admin management"
        title="Opportunity Management"
        description="Find a listing, edit a draft or change its publication status."
      >
        <Link
          prefetch={false}
          className="workspace-action"
          href="/dashboard/admin/opportunities/new"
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
          helper="All directory listings"
          label="Total opportunities"
          value={totalCount.toString()}
        />
        <StatCard
          helper="Published listings"
          label="Published"
          href={pathname + "?status=PUBLISHED"}
          value={publishedCount.toString()}
        />
        <StatCard
          helper="Still in preparation"
          label="Drafts"
          href={pathname + "?status=DRAFT"}
          value={draftCount.toString()}
        />
        <StatCard
          helper="Available organizations"
          label="Partners"
          value={partnerCount.toString()}
        />
      </StatGroup>

      <section className="workspace-panel">
        <form key={redirectTo} className="workspace-filters">
          <label className="text-sm font-medium text-foreground">
            Search
            <input
              className="workspace-field mt-2"
              defaultValue={query}
              name="q"
              maxLength={dashboardSearchLimit}
              aria-describedby="opportunities-search-hint"
              placeholder="Title or partner"
            />
            <span id="opportunities-search-hint" className="sr-only">
              Search by title, specialty, location, or partner.
            </span>
          </label>
          <label className="text-sm font-medium text-foreground">
            Status
            <select
              className="workspace-field mt-2"
              defaultValue={status}
              name="status"
            >
              <option value="">All statuses</option>
              {opportunityStatusOptions.map((option) => (
                <option key={option} value={option}>
                  {formatEnumLabel(option)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Type
            <select
              className="workspace-field mt-2"
              defaultValue={type}
              name="type"
            >
              <option value="">All types</option>
              {opportunityTypeOptions.map((option) => (
                <option key={option} value={option}>
                  {formatEnumLabel(option)}
                </option>
              ))}
            </select>
          </label>
          <div>
            <button className="workspace-action" type="submit">
              Apply filters
            </button>
            <Link
              className="workspace-secondary"
              href={pathname}
              prefetch={false}
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      <h2 className="workspace-title">
        {filteredCount.toLocaleString("en-US")}{" "}
        {filteredCount === 1 ? "listing" : "listings"}
      </h2>
      <OpportunityList opportunities={opportunities} redirectTo={redirectTo} />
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
