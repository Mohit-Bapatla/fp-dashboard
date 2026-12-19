import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import {
  StaffPartnerCrmList,
  type StaffPartnerCrmItem,
} from "@/components/staff/staff-partner-crm-list";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { Prisma } from "@/generated/prisma/client";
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
    q?: string;
    status?: string;
  }>;
};

export default async function StaffPartnersPage({
  searchParams,
}: StaffPartnersPageProps) {
  await assertPlacementQueueAccess();

  const params = await searchParams;
  const query = params.q?.trim() ?? "";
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

  const [partners, totalCount, followUpCount, partneredCount] =
    await Promise.all([
      prisma.partnerOrganization.findMany({
        where,
        orderBy: [{ nextFollowUpAt: "asc" }, { updatedAt: "desc" }],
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
              outreachTasks: true,
            },
          },
        },
      }),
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
  const redirectParams = new URLSearchParams();

  if (query) {
    redirectParams.set("q", query);
  }

  if (status) {
    redirectParams.set("status", status);
  }

  const redirectTo = redirectParams.toString()
    ? `/dashboard/staff/partners?${redirectParams}`
    : "/dashboard/staff/partners";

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
        <form className="workspace-filters">
          <label className="text-sm font-medium text-foreground">
            Search
            <input
              className="workspace-field mt-2"
              defaultValue={query}
              name="q"
              placeholder="Search partner, contact email, type, or location"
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
    </div>
  );
}
