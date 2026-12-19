import { redirect } from "next/navigation";
import {
  buildPageHref,
  getPageParam,
  getPagination,
  getSearchTerm,
  getTotalPages,
} from "@/lib/pagination";
import { staffListNavigation } from "../list-navigation";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import {
  NewContactForm,
  StaffContactCrmList,
  type StaffContactCrmItem,
} from "@/components/staff/staff-contact-crm-list";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

type StaffContactsPageProps = {
  searchParams: Promise<{
    page?: string | string[];
    organizationId?: string;
    q?: string | string[];
  }>;
};

export default async function StaffContactsPage({
  searchParams,
}: StaffContactsPageProps) {
  await assertPlacementQueueAccess();

  const params = await searchParams;
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  const query = getSearchTerm(params.q);
  const organizations = await prisma.partnerOrganization.findMany({
    where: { isSystemPlaceholder: false },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true },
  });
  const organizationIds = new Set(organizations.map((org) => org.id));
  const organizationId =
    params.organizationId && organizationIds.has(params.organizationId)
      ? params.organizationId
      : "";
  const where: Prisma.OutreachContactWhereInput = {
    organization: { isSystemPlaceholder: false },
  };

  if (query) {
    where.OR = [
      { firstName: { contains: query } },
      { lastName: { contains: query } },
      { email: { contains: query } },
      { title: { contains: query } },
      { organization: { name: { contains: query } } },
    ];
  }

  if (organizationId) {
    where.organizationId = organizationId;
  }

  const [contacts, filteredCount, totalCount, followUpCount] =
    await Promise.all([
      prisma.outreachContact.findMany({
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
          email: true,
          firstName: true,
          lastContactedAt: true,
          lastName: true,
          nextFollowUpAt: true,
          notes: true,
          organizationId: true,
          organization: { select: { name: true } },
          phone: true,
          title: true,
        },
      }),
      prisma.outreachContact.count({ where }),
      prisma.outreachContact.count({
        where: { organization: { isSystemPlaceholder: false } },
      }),
      prisma.outreachContact.count({
        where: {
          nextFollowUpAt: { lte: new Date() },
          organization: { isSystemPlaceholder: false },
        },
      }),
    ]);
  const { pathname, filters, redirectTo } = staffListNavigation(
    "contacts",
    page,
    { q: query, organizationId },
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
        eyebrow="Outreach contacts"
        title="Contacts"
        description="Manage partner contacts, follow-up dates, and relationship notes."
      />

      <StatGroup>
        <StatCard
          helper="All outreach contacts linked to partner organizations."
          label="Contacts"
          value={totalCount.toString()}
        />
        <StatCard
          helper="Contacts with follow-ups due today or earlier."
          label="Due follow-ups"
          value={followUpCount.toString()}
        />
      </StatGroup>

      <section className="workspace-panel">
        <form
          key={redirectTo}
          aria-label="Filter contacts"
          className="workspace-filters"
        >
          <label className="text-sm font-medium text-foreground">
            Search
            <input
              className="workspace-field mt-2"
              defaultValue={query}
              name="q"
              aria-describedby="contacts-search-hint"
              placeholder="Name or email"
            />
            <span id="contacts-search-hint" className="sr-only">
              Search by name, email or organization.
            </span>
          </label>
          <label className="text-sm font-medium text-foreground">
            Organization
            <select
              className="workspace-field mt-2"
              defaultValue={organizationId}
              name="organizationId"
            >
              <option value="">All organizations</option>
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name}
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
              href="/dashboard/staff/contacts"
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      <NewContactForm organizations={organizations} redirectTo={redirectTo} />
      <StaffContactCrmList
        contacts={contacts as StaffContactCrmItem[]}
        organizations={organizations}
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
