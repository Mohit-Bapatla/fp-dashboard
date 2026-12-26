import {
  submittedApplicationScope,
  submittedStatuses,
} from "@/lib/applications/submission";
import { redirect } from "next/navigation";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import { ApplicationFilters } from "@/components/admin/application-filters";
import { AdminApplicationList } from "@/components/admin/admin-application-list";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { Prisma } from "@/generated/prisma/client";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { getRecordCommentLookup } from "@/lib/comments/record-comments";
import { prisma } from "@/lib/db/prisma";
import {
  getPageParam,
  getPagination,
  getTotalPages,
  buildPageHref,
  getSearchTerm,
} from "@/lib/pagination";

type AdminApplicationsPageProps = {
  searchParams: Promise<{
    q?: string | string[];
    organizationId?: string;
    opportunityId?: string;
    error?: string;
    page?: string | string[];
    status?: string;
  }>;
};

const statusOptions = submittedStatuses;

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getStatusFilter(value: string | undefined) {
  return value && statusOptions.includes(value as ApplicationStatus)
    ? (value as ApplicationStatus)
    : "";
}

export default async function AdminApplicationsPage({
  searchParams,
}: AdminApplicationsPageProps) {
  await assertAdminAccess();

  const params = await searchParams;
  const query = getSearchTerm(params.q);
  const status = getStatusFilter(params.status);
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  const [organizations, opportunities] = await Promise.all([
    prisma.partnerOrganization.findMany({
      where: { isSystemPlaceholder: false },
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
      },
    }),
    prisma.opportunity.findMany({
      where: {
        organization: { isSystemPlaceholder: false },
        visibility: "PUBLIC_DIRECTORY",
      },
      orderBy: {
        title: "asc",
      },
      select: {
        id: true,
        title: true,
        organizationId: true,
        organization: {
          select: {
            name: true,
          },
        },
      },
    }),
  ]);
  const organizationIds = new Set(
    organizations.map((organization) => organization.id),
  );
  const opportunityIds = new Set(
    opportunities.map((opportunity) => opportunity.id),
  );
  const organizationId =
    params.organizationId && organizationIds.has(params.organizationId)
      ? params.organizationId
      : "";
  const opportunityId =
    params.opportunityId && opportunityIds.has(params.opportunityId)
      ? params.opportunityId
      : "";
  const where: Prisma.ApplicationWhereInput = {
    ...submittedApplicationScope,
    opportunity: {
      organization: { isSystemPlaceholder: false },
      visibility: "PUBLIC_DIRECTORY",
    },
  };

  if (query) {
    where.OR = [
      {
        studentProfile: {
          user: {
            email: {
              contains: query,
            },
          },
        },
      },
      {
        studentProfile: {
          user: {
            firstName: {
              contains: query,
            },
          },
        },
      },
      {
        studentProfile: {
          user: {
            lastName: {
              contains: query,
            },
          },
        },
      },
      {
        opportunity: {
          title: {
            contains: query,
          },
        },
      },
      {
        opportunity: {
          organization: {
            name: {
              contains: query,
            },
          },
        },
      },
    ];
  }

  if (status) {
    where.status = status;
  }

  if (organizationId || opportunityId) {
    where.opportunity = {
      organization: { isSystemPlaceholder: false },
      visibility: "PUBLIC_DIRECTORY",
      ...(organizationId ? { organizationId } : {}),
      ...(opportunityId ? { id: opportunityId } : {}),
    };
  }

  const [
    applications,
    platformApplicationCount,
    filteredCount,
    needsReviewCount,
    interviewCount,
  ] = await Promise.all([
    prisma.application.findMany({
      where,
      orderBy: [{ submittedAt: "desc" }, { createdAt: "desc" }, { id: "asc" }],
      skip: pagination.skip,
      take: pagination.take,
      select: {
        id: true,
        status: true,
        statement: true,
        submittedAt: true,
        createdAt: true,
        reviewedAt: true,
        onboardingItems: {
          orderBy: {
            createdAt: "asc",
          },
          select: {
            completedAt: true,
            description: true,
            id: true,
            required: true,
            reviewedAt: true,
            reviewerNotes: true,
            status: true,
            studentNotes: true,
            submittedAt: true,
            title: true,
          },
        },
        interviewRequests: {
          orderBy: {
            createdAt: "desc",
          },
          select: {
            id: true,
            location: true,
            meetingLink: true,
            notes: true,
            selectedSlotId: true,
            status: true,
            studentResponseNotes: true,
            proposedSlots: {
              orderBy: {
                startsAt: "asc",
              },
              select: {
                endsAt: true,
                id: true,
                selected: true,
                startsAt: true,
              },
            },
          },
        },
        resume: {
          select: {
            fileName: true,
          },
        },
        opportunity: {
          select: {
            id: true,
            title: true,
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        studentProfile: {
          select: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    }),
    prisma.application.count({
      where: {
        ...submittedApplicationScope,
        opportunity: {
          organization: { isSystemPlaceholder: false },
          visibility: "PUBLIC_DIRECTORY",
        },
      },
    }),
    prisma.application.count({
      where,
    }),
    prisma.application.count({
      where: {
        ...submittedApplicationScope,
        opportunity: {
          organization: { isSystemPlaceholder: false },
          visibility: "PUBLIC_DIRECTORY",
        },
        status: {
          in: ["SUBMITTED", "UNDER_REVIEW"],
        },
      },
    }),
    prisma.application.count({
      where: {
        ...submittedApplicationScope,
        opportunity: {
          organization: { isSystemPlaceholder: false },
          visibility: "PUBLIC_DIRECTORY",
        },
        status: "INTERVIEW",
      },
    }),
  ]);
  const totalPages = getTotalPages(filteredCount, pagination.pageSize);
  const pathname = "/dashboard/admin/applications";
  const filters: Record<string, string> = {
    ...(query ? { q: query } : {}),
    ...(status ? { status } : {}),
    ...(organizationId ? { organizationId } : {}),
    ...(opportunityId ? { opportunityId } : {}),
  };
  if (page > totalPages) {
    redirect(
      buildPageHref({ page: totalPages, pathname, searchParams: filters }),
    );
  }
  const redirectTo = buildPageHref({ page, pathname, searchParams: filters });
  const commentsFor = await getRecordCommentLookup("APPLICATION", applications);
  const applicationsWithThreads = applications.map((application) => ({
    ...application,
    commentThread: commentsFor(application.id),
  }));

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="Applications"
        description="Open a submission to review materials or update its status."
      />

      {typeof params.error === "string" && params.error && (
        <p
          className="workspace-caution rounded-lg border p-4 text-sm"
          role="alert"
        >
          {params.error}
        </p>
      )}

      <StatGroup label="Admin application stats" compact>
        <StatCard
          helper="Submitted applications for public listings."
          label="Applications"
          value={platformApplicationCount.toString()}
        />
        <StatCard
          helper="Submitted or under-review applications."
          label="Needs review"
          value={needsReviewCount.toString()}
        />
        <StatCard
          helper="Applications currently marked for interview."
          label="Interview"
          value={interviewCount.toString()}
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
              aria-describedby="applications-search-hint"
              placeholder="Student or listing"
            />
            <span id="applications-search-hint" className="sr-only">
              Search by student, opportunity, or partner.
            </span>
          </label>
          <ApplicationFilters
            active={
              [status, organizationId, opportunityId].filter(Boolean).length
            }
          >
            <label className="text-sm font-medium text-foreground">
              Status
              <select
                className="workspace-field mt-2"
                defaultValue={status}
                name="status"
              >
                <option value="">Any status</option>
                {statusOptions.map((option) => (
                  <option key={option} value={option}>
                    {formatEnumLabel(option)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-foreground">
              Partner
              <select
                className="workspace-field mt-2"
                defaultValue={organizationId}
                name="organizationId"
              >
                <option value="">All partners</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-foreground">
              Opportunity
              <select
                className="workspace-field mt-2"
                defaultValue={opportunityId}
                name="opportunityId"
              >
                <option value="">All opportunities</option>
                {opportunities.map((opportunity) => (
                  <option key={opportunity.id} value={opportunity.id}>
                    {opportunity.title} - {opportunity.organization.name}
                  </option>
                ))}
              </select>
            </label>
          </ApplicationFilters>
          <div className="flex flex-wrap gap-3">
            <button className="workspace-action" type="submit">
              Apply
            </button>
            <Link
              prefetch={false}
              className="workspace-secondary"
              href="/dashboard/admin/applications"
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      <AdminApplicationList
        applications={applicationsWithThreads}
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
