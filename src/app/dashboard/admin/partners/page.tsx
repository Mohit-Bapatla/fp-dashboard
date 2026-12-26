import { OrganizationRecordForm } from "@/components/admin/organization-record-form";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { isOpportunityDiscoverable } from "@/lib/opportunities/student-visibility";
import { submittedApplicationScope } from "@/lib/applications/submission";
import { redirect } from "next/navigation";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import {
  createAdminPartnerOrganization,
  linkPartnerUserToOrganization,
} from "@/app/dashboard/admin/partners/actions";
import {
  AdminPartnerList,
  type AdminPartnerListItem,
} from "@/components/admin/admin-partner-list";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { Prisma } from "@/generated/prisma/client";
import type { PartnerStatus } from "@/generated/prisma/enums";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";
import {
  getPageParam,
  getPagination,
  getTotalPages,
  buildPageHref,
  getSearchTerm,
} from "@/lib/pagination";

type AdminPartnersPageProps = {
  searchParams: Promise<{
    error?: string;
    partnerError?: string;
    linkError?: string;
    partnerSaved?: string;
    partnerLinked?: string;
    page?: string | string[];
    q?: string | string[];
    status?: string;
  }>;
};

const partnerStatusOptions: PartnerStatus[] = [
  "NOT_CONTACTED",
  "CONTACTED",
  "FOLLOW_UP_NEEDED",
  "INTERESTED",
  "MEETING_SCHEDULED",
  "PARTNERED",
  "REJECTED",
  "NO_RESPONSE",
  "PAUSED",
];

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getStatusFilter(value: string | undefined) {
  return value && partnerStatusOptions.includes(value as PartnerStatus)
    ? (value as PartnerStatus)
    : "";
}

export default async function AdminPartnersPage({
  searchParams,
}: AdminPartnersPageProps) {
  await assertAdminAccess();

  const params = await searchParams;
  const query = getSearchTerm(params.q);
  const status = getStatusFilter(params.status);
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  const where: Prisma.PartnerOrganizationWhereInput = {
    isSystemPlaceholder: false,
  };

  if (query) {
    where.OR = [
      {
        name: {
          contains: query,
          mode: "insensitive",
        },
      },
      {
        contactEmail: {
          contains: query,
          mode: "insensitive",
        },
      },
      {
        type: {
          contains: query,
          mode: "insensitive",
        },
      },
      {
        location: {
          contains: query,
          mode: "insensitive",
        },
      },
      {
        city: {
          contains: query,
          mode: "insensitive",
        },
      },
      {
        state: {
          contains: query,
          mode: "insensitive",
        },
      },
      {
        country: {
          contains: query,
          mode: "insensitive",
        },
      },
    ];
  }

  if (status) {
    where.status = status;
  }

  const [
    partners,
    totalCount,
    filteredCount,
    partneredCount,
    opportunityCount,
    pendingPartnerUsers,
    organizationOptions,
  ] = await Promise.all([
    prisma.partnerOrganization.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: pagination.skip,
      take: pagination.take,
      select: {
        id: true,
        name: true,
        status: true,
        type: true,
        location: true,
        city: true,
        state: true,
        country: true,
        contactEmail: true,
        website: true,
        healthcareFocus: true,
        specialtyAreas: true,
        verificationStatus: true,
        lastContactedAt: true,
        nextFollowUpAt: true,
        outreachTasks: {
          orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
          take: 4,
          select: { title: true, status: true, dueAt: true, completedAt: true },
        },
        createdAt: true,
        _count: {
          select: {
            members: true,
            opportunities: { where: { visibility: "PUBLIC_DIRECTORY" } },
          },
        },
        opportunities: {
          where: { visibility: "PUBLIC_DIRECTORY" },
          select: {
            id: true,
            title: true,
            relationshipType: true,
            verificationStatus: true,
            status: true,
            deadline: true,
            availabilityStatus: true,
            opensAt: true,
            _count: {
              select: {
                applications: {
                  where: {
                    ...submittedApplicationScope,
                    opportunity: {
                      visibility: "PUBLIC_DIRECTORY",
                      organization: { isSystemPlaceholder: false },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.partnerOrganization.count({
      where: { isSystemPlaceholder: false },
    }),
    prisma.partnerOrganization.count({
      where,
    }),
    prisma.partnerOrganization.count({
      where: {
        isSystemPlaceholder: false,
        status: "PARTNERED",
        verificationStatus: "VERIFIED",
      },
    }),
    prisma.opportunity.count({
      where: {
        visibility: "PUBLIC_DIRECTORY",
        organization: { isSystemPlaceholder: false },
      },
    }),
    prisma.user.findMany({
      where: {
        role: "PARTNER",
        partnerMemberships: {
          none: {},
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
      },
    }),
    prisma.partnerOrganization.findMany({
      where: { isSystemPlaceholder: false, verificationStatus: "VERIFIED" },
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
      },
    }),
  ]);
  const totalPages = getTotalPages(filteredCount, pagination.pageSize);
  const pathname = "/dashboard/admin/partners";
  const filters: Record<string, string> = {
    ...(query ? { q: query } : {}),
    ...(status ? { status } : {}),
  };
  if (page > totalPages) {
    redirect(
      buildPageHref({ page: totalPages, pathname, searchParams: filters }),
    );
  }
  const redirectTo = buildPageHref({ page, pathname, searchParams: filters });

  const problem =
    params.partnerError === "missing-name"
      ? "Enter an organization name."
      : params.partnerError === "reserved-name"
        ? "This name is reserved for private workspaces. Choose a different name."
        : params.linkError === "missing-fields"
          ? "Select both a partner account and an organization."
          : params.linkError === "not-found"
            ? "The account or organization is no longer available. Review the current list and try again."
            : null;
  const confirmation =
    params.partnerLinked === "1"
      ? "The partner account is now linked to the organization."
      : params.partnerSaved === "1"
        ? "Partner organization saved."
        : null;
  const partnerItems: AdminPartnerListItem[] = partners.map((partner) => ({
    id: partner.id,
    name: partner.name,
    status: partner.status,
    type: partner.type,
    location: partner.location,
    city: partner.city,
    state: partner.state,
    country: partner.country,
    contactEmail: partner.contactEmail,
    website: partner.website,
    focus: [partner.healthcareFocus, ...partner.specialtyAreas]
      .filter(Boolean)
      .join(", "),
    verificationStatus: partner.verificationStatus,
    lastContactedAt: partner.lastContactedAt,
    nextFollowUpAt: partner.nextFollowUpAt,
    tasks: partner.outreachTasks,
    listings: partner.opportunities.slice(0, 6),
    livePartnerOffer: partner.opportunities.some(
      (o) =>
        o.relationshipType === "FP_PARTNER" && isOpportunityDiscoverable(o),
    ),
    createdAt: partner.createdAt,
    memberCount: partner._count.members,
    opportunityCount: partner._count.opportunities,
    applicationCount: partner.opportunities.reduce(
      (total, opportunity) => total + opportunity._count.applications,
      0,
    ),
  }));

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Partner records"
        title="Organizations"
        description="Review listed hosts and institutional relationships. A verified source alone does not confirm a partnership."
      />

      {typeof params.error === "string" && params.error && (
        <p
          className="workspace-caution rounded-lg border p-4 text-sm"
          role="alert"
        >
          {params.error}
        </p>
      )}
      {problem && (
        <p
          className="workspace-caution rounded-lg border p-4 text-sm"
          role="alert"
        >
          {problem}
        </p>
      )}
      {confirmation && (
        <p
          className="workspace-positive rounded-lg border p-4 text-sm"
          role="status"
        >
          {confirmation}
        </p>
      )}

      <StatGroup label="Admin partner stats">
        <StatCard
          helper="All represented and prospective organizations."
          label="Organizations"
          value={totalCount.toString()}
        />
        <StatCard
          helper="Verified organizations with confirmed partnership status."
          label="Partnered"
          value={partneredCount.toString()}
        />
        <StatCard
          helper="Opportunities connected to partner organizations."
          label="Opportunities"
          value={opportunityCount.toString()}
        />
      </StatGroup>

      <section className="space-y-3">
        <details className="workspace-panel workspace-disclosure">
          <summary>
            <span className="workspace-title">Add partner organization</span>
          </summary>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            An exact name match updates the existing organization’s status and
            any details you enter. Leave optional fields blank to keep their
            current values.
          </p>
          <OrganizationRecordForm
            action={createAdminPartnerOrganization}
            redirectTo={redirectTo}
          >
            <label className="text-sm font-medium text-foreground">
              Status
              <select
                className="workspace-field mt-2"
                defaultValue=""
                name="status"
                required
              >
                <option value="">Choose a status</option>
                {partnerStatusOptions.map((option) => (
                  <option key={option} value={option}>
                    {formatEnumLabel(option)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-foreground">
              Type
              <input
                className="workspace-field mt-2"
                name="type"
                placeholder="Clinic, hospital, lab"
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Contact email
              <input
                className="workspace-field mt-2"
                name="contactEmail"
                type="email"
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Website
              <input
                className="workspace-field mt-2"
                name="website"
                type="url"
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Location
              <input
                className="workspace-field mt-2"
                name="location"
                placeholder="Dallas, TX"
              />
            </label>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-foreground">
                Description
                <textarea
                  className="workspace-field mt-2 min-h-24"
                  name="description"
                />
              </label>
            </div>
          </OrganizationRecordForm>
        </details>

        <details className="workspace-panel workspace-disclosure">
          <summary id="link-partners">
            <span className="workspace-title">
              Approve and link partner users
            </span>
            <span className="workspace-badge workspace-info">
              {pendingPartnerUsers.length} pending
            </span>
          </summary>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Link an account only after confirming the person’s authority at a
            verified organization.
          </p>
          {pendingPartnerUsers.length > 0 && organizationOptions.length > 0 ? (
            <div className="mt-5 space-y-4">
              {pendingPartnerUsers.map((user) => (
                <form
                  action={linkPartnerUserToOrganization}
                  className="rounded-lg border border-border bg-muted/30 p-4"
                  key={user.id}
                >
                  <input name="redirectTo" type="hidden" value={redirectTo} />
                  <input name="partnerUserId" type="hidden" value={user.id} />
                  <p className="text-sm font-semibold text-foreground">
                    {[user.firstName, user.lastName]
                      .filter(Boolean)
                      .join(" ") || user.email}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {user.email}
                  </p>
                  <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)] md:items-end">
                    <label className="text-sm font-medium text-foreground">
                      Organization
                      <select
                        className="workspace-field mt-2"
                        name="organizationId"
                        required
                      >
                        <option value="">Select verified organization</option>
                        {organizationOptions.map((organization) => (
                          <option key={organization.id} value={organization.id}>
                            {organization.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-medium text-foreground">
                      Title
                      <input
                        className="workspace-field mt-2"
                        name="title"
                        placeholder="Coordinator"
                      />
                    </label>
                    <label className="flex gap-3 text-sm leading-6 md:col-span-2">
                      <input
                        className="mt-0.5 size-5 shrink-0 accent-primary"
                        type="checkbox"
                        required
                        name="authority"
                        value="confirmed"
                      />{" "}
                      I verified this person’s authority with the institution
                      through an independent channel. Linking grants access to
                      authorized organization records.
                    </label>
                    <SubmitAction
                      label={`Link ${user.email}`}
                      pendingLabel="Linking…"
                      className="workspace-action justify-self-start"
                      review={{
                        heading: "Link this partner account?",
                        subject: user.email,
                        selection: "organizationId",
                        selectionLabel: "Organization",
                        explanation:
                          "Linking gives this account access to authorized records for the selected organization.",
                        confirm: "Link account",
                      }}
                    >
                      Link
                    </SubmitAction>
                  </div>
                </form>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm leading-6 text-muted-foreground">
              {pendingPartnerUsers.length === 0 ? (
                "No partner accounts are waiting for a link."
              ) : (
                <>
                  {totalCount === 0
                    ? "Add an organization above, then verify it before linking an account."
                    : "No verified organizations are available to link."}{" "}
                  <Link
                    className="font-semibold text-primary underline underline-offset-4"
                    href="/dashboard/admin/moderation#partners"
                    prefetch={false}
                  >
                    Review organization verification
                  </Link>
                </>
              )}
            </div>
          )}
        </details>
      </section>

      <section className="workspace-panel">
        <form key={redirectTo} className="workspace-filters">
          <label className="text-sm font-medium text-foreground">
            Search
            <input
              className="workspace-field mt-2"
              defaultValue={query}
              name="q"
              aria-describedby="partners-search-hint"
              placeholder="Name or contact"
            />
            <span id="partners-search-hint" className="sr-only">
              Search by name, contact, type, or location.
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
              {partnerStatusOptions.map((option) => (
                <option key={option} value={option}>
                  {formatEnumLabel(option)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-3">
            <button className="workspace-secondary" type="submit">
              Apply filters
            </button>
            <Link
              prefetch={false}
              className="workspace-secondary"
              href="/dashboard/admin/partners"
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      <AdminPartnerList partners={partnerItems} />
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
