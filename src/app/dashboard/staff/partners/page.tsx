import { redirect } from "next/navigation";
import {
  buildPageHref,
  getPageParam,
  getPagination,
  getSearchTerm,
  getTotalPages,
} from "@/lib/pagination";
import { staffListNavigation } from "../list-navigation";
import { visibleOutreachTaskScope } from "../task-scope";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import {
  StaffPartnerCrmList,
  type StaffPartnerCrmItem,
} from "@/components/staff/staff-partner-crm-list";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import type { Prisma } from "@/generated/prisma/client";
import type { PartnerStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db/prisma";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";
import {
  formatEnumLabel,
  isPartnerStatus,
  partnerStatusOptions,
} from "@/lib/staff/crm-validation";

type StaffPartnersPageProps = {
  searchParams: Promise<{
    page?: string | string[];
    q?: string | string[];
    status?: string;
  }>;
};

export default async function StaffPartnersPage({
  searchParams,
}: StaffPartnersPageProps) {
  await assertPlacementQueueAccess();

  const params = await searchParams;
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  const query = getSearchTerm(params.q);
  const status =
    params.status && isPartnerStatus(params.status) ? params.status : "";
  const where: Prisma.PartnerOrganizationWhereInput = {
    isSystemPlaceholder: false,
  };

  if (query) {
    where.OR = [
      { name: { contains: query } },
      { contactEmail: { contains: query } },
      { type: { contains: query } },
      { location: { contains: query } },
      { city: { contains: query } },
      { state: { contains: query } },
      { country: { contains: query } },
    ];
  }

  if (status) {
    where.status = status as PartnerStatus;
  }

  const [partners, filteredCount, totalCount, followUpCount, partneredCount] =
    await Promise.all([
      prisma.partnerOrganization.findMany({
        where,
        orderBy: [
          { nextFollowUpAt: "asc" },
          { updatedAt: "desc" },
          { id: "asc" },
        ],
        skip: pagination.skip,
        take: pagination.take,
        select: {
          id: true,
          contactEmail: true,
          createdAt: true,
          description: true,
          lastContactedAt: true,
          location: true,
          name: true,
          nextFollowUpAt: true,
          status: true,
          type: true,
          _count: {
            select: {
              opportunities: true,
              outreachContacts: true,
              outreachTasks: { where: visibleOutreachTaskScope },
            },
          },
        },
      }),
      prisma.partnerOrganization.count({ where }),
      prisma.partnerOrganization.count({
        where: { isSystemPlaceholder: false },
      }),
      prisma.partnerOrganization.count({
        where: {
          isSystemPlaceholder: false,
          nextFollowUpAt: {
            lte: new Date(),
          },
        },
      }),
      prisma.partnerOrganization.count({
        where: {
          isSystemPlaceholder: false,
          status: "PARTNERED",
        },
      }),
    ]);
  const { pathname, filters, redirectTo } = staffListNavigation(
    "partners",
    page,
    { q: query, status },
  );
  const totalPages = getTotalPages(filteredCount, pagination.pageSize);
  if (page > totalPages) {
    redirect(
      buildPageHref({ page: totalPages, pathname, searchParams: filters }),
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Partner CRM"
        title="Partner Organizations"
        description="Track outreach status, follow-up dates, notes, contacts, and active partner relationship work."
      />

      <StatGroup>
        <StatCard
          helper="All partner organization records."
          label="Partners"
          value={totalCount.toString()}
        />
        <StatCard
          helper="Partners with follow-ups due today or earlier."
          label="Due follow-ups"
          value={followUpCount.toString()}
        />
        <StatCard
          helper="Organizations marked as partnered."
          label="Partnered"
          value={partneredCount.toString()}
        />
      </StatGroup>

      <section className="workspace-panel">
        <form
          key={redirectTo}
          aria-label="Filter partners"
          className="workspace-filters"
        >
          <label className="text-sm font-medium text-foreground">
            Search
            <input
              className="workspace-field mt-2"
              defaultValue={query}
              name="q"
              placeholder="Name, email or location"
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Status
            <select
              className="workspace-field mt-2"
              defaultValue={status}
              name="status"
            >
              <option value="">All statuses</option>
              {partnerStatusOptions.map((option) => (
                <option key={option} value={option}>
                  {formatEnumLabel(option)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-3">
            <button className="workspace-action" type="submit">
              Apply
            </button>
            <Link
              prefetch={false}
              className="workspace-secondary"
              href="/dashboard/staff/partners"
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      <StaffPartnerCrmList
        partners={partners as StaffPartnerCrmItem[]}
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
