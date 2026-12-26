import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { ModerationQueue } from "@/components/admin/moderation-queue";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { dashboardSearch, dashboardSearchLimit } from "@/lib/dashboard/search";
import { getModerationPage } from "@/lib/moderation/queue";
import { getPageParam, getTotalPages, buildPageHref } from "@/lib/pagination";

const pathname = "/dashboard/admin/moderation";
export default async function AdminModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await assertAdminAccess();
  const params = await searchParams;
  const { error } = params;
  const query = dashboardSearch(params.q);
  const page = getPageParam(params.page);
  const partnerPage = getPageParam(params.partnerPage);
  const {
    opportunities,
    partners,
    partnerCount,
    pendingCount,
    flaggedCount,
    total,
    partnerTotal,
  } = await getModerationPage(page, partnerPage, query);
  const totalPages = getTotalPages(total);
  const partnerPages = getTotalPages(partnerTotal);
  const filters: Record<string, string> = {
    ...(query ? { q: query } : {}),
    ...(partnerPage > 1 && partnerPages > 1
      ? { partnerPage: String(Math.min(partnerPage, partnerPages)) }
      : {}),
  };
  const redirectTo = buildPageHref({
    page: Math.min(page, totalPages),
    pathname,
    searchParams: filters,
  });
  if (page > totalPages || partnerPage > partnerPages) redirect(redirectTo);

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Quality and safety"
        title="Moderation"
        description="Review partner verification state, opportunity quality checks, moderation flags, and safe publish/reject/archive actions."
      />

      {typeof error === "string" && error && (
        <p
          className="workspace-caution rounded-lg border p-4 text-sm"
          role="alert"
        >
          {error}
        </p>
      )}
      <StatGroup>
        <StatCard
          helper="Partners that are not currently verified."
          label="Unverified partners"
          value={partnerCount.toString()}
        />
        <StatCard
          helper="Opportunities waiting for moderation."
          label="Pending"
          value={pendingCount.toString()}
        />
        <StatCard
          helper="Opportunities with stored moderation flags."
          label="Flagged"
          value={flaggedCount.toString()}
        />
      </StatGroup>

      <form className="workspace-panel workspace-filters" key={query}>
        <label className="text-sm font-medium text-foreground">
          Search both queues
          <input
            name="q"
            type="search"
            maxLength={dashboardSearchLimit}
            placeholder="Title, organization or partner email"
            className="workspace-field mt-2"
            defaultValue={query}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="workspace-action">
            Search
          </button>
          {query && (
            <Link
              prefetch={false}
              href={pathname}
              className="workspace-secondary"
            >
              Clear
            </Link>
          )}
        </div>
      </form>
      <ModerationQueue
        opportunities={opportunities}
        partners={partners}
        redirectTo={redirectTo}
        filtered={Boolean(query)}
        listingNavigation={
          <PaginationControls
            page={page}
            pathname={pathname}
            searchParams={filters}
            totalCount={total}
            totalPages={totalPages}
            anchor="listings"
            label="Opportunity moderation pages"
          />
        }
        partnerNavigation={
          <PaginationControls
            page={partnerPage}
            pathname={pathname}
            searchParams={{
              ...filters,
              ...(page > 1 ? { page: String(page) } : {}),
            }}
            totalCount={partnerTotal}
            totalPages={partnerPages}
            pageKey="partnerPage"
            anchor="partners"
            label="Partner verification pages"
          />
        }
      />
    </div>
  );
}
