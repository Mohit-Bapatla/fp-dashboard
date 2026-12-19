import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import {
  NewContactForm,
  StaffContactCrmList,
  type StaffContactCrmItem,
} from "@/components/staff/staff-contact-crm-list";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

type StaffContactsPageProps = {
  searchParams: Promise<{
    organizationId?: string;
    q?: string;
  }>;
};

export default async function StaffContactsPage({
  searchParams,
}: StaffContactsPageProps) {
  await assertPlacementQueueAccess();

  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const organizations = await prisma.partnerOrganization.findMany({
    where: { isSystemPlaceholder: false },
    orderBy: { name: "asc" },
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

  const [contacts, totalCount, followUpCount] = await Promise.all([
    prisma.outreachContact.findMany({
      where,
      orderBy: [{ nextFollowUpAt: "asc" }, { updatedAt: "desc" }],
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
  const redirectParams = new URLSearchParams();

  if (query) redirectParams.set("q", query);
  if (organizationId) redirectParams.set("organizationId", organizationId);

  const redirectTo = redirectParams.toString()
    ? `/dashboard/staff/contacts?${redirectParams}`
    : "/dashboard/staff/contacts";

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
        <form className="workspace-filters">
          <label className="text-sm font-medium text-foreground">
            Search
            <input
              className="workspace-field mt-2"
              defaultValue={query}
              name="q"
              placeholder="Search name, email, title, or organization"
            />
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
    </div>
  );
}
