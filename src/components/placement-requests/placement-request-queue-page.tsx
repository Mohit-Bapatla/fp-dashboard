import { redirect } from "next/navigation";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import {
  buildPageHref,
  getPageParam,
  getPagination,
  getTotalPages,
  getSearchTerm,
} from "@/lib/pagination";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import {
  PlacementRequestQueue,
  type PlacementRequestQueueItem,
} from "@/components/placement-requests/placement-request-queue";
import { Prisma } from "@/generated/prisma/client";
import type { PlacementRequestStatus } from "@/generated/prisma/enums";
import { getRecordCommentLookup } from "@/lib/comments/record-comments";
import { prisma } from "@/lib/db/prisma";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";
import {
  formatEnumLabel,
  isPlacementRequestPriority,
  isPlacementRequestStatus,
  placementRequestPriorityOptions,
  placementRequestStatusOptions,
} from "@/lib/placement-requests/validation";

type PlacementRequestQueuePageProps = {
  activeHref: string;
  description: string;
  searchParams: {
    assignedStaffId?: string;
    priority?: string;
    q?: string | string[];
    page?: string | string[];
    status?: string;
  };
  title: string;
};

export async function PlacementRequestQueuePage({
  activeHref,
  description,
  searchParams,
  title,
}: PlacementRequestQueuePageProps) {
  const access = await assertPlacementQueueAccess();

  const query = getSearchTerm(searchParams.q);
  const page = getPageParam(searchParams.page);
  const pagination = getPagination(page);
  const status = searchParams.status
    ? isPlacementRequestStatus(searchParams.status)
      ? searchParams.status
      : ""
    : "";
  const priority = searchParams.priority
    ? isPlacementRequestPriority(searchParams.priority)
      ? searchParams.priority
      : ""
    : "";
  const staffUsers = await prisma.user.findMany({
    where: {
      role: "STAFF",
    },
    orderBy: [
      {
        firstName: "asc",
      },
      {
        email: "asc",
      },
    ],
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
    },
  });
  const staffIds = new Set(staffUsers.map((user) => user.id));
  const assignedStaffId =
    searchParams.assignedStaffId && staffIds.has(searchParams.assignedStaffId)
      ? searchParams.assignedStaffId
      : "";
  const where: Prisma.PlacementRequestWhereInput = {};

  if (query) {
    where.OR = [
      {
        title: {
          contains: query,
        },
      },
      {
        description: {
          contains: query,
        },
      },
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
        studentProfile: {
          school: {
            contains: query,
          },
        },
      },
    ];
  }

  if (status) {
    where.status = status as PlacementRequestStatus;
  }

  if (priority) {
    where.priority = priority;
  }

  if (assignedStaffId) {
    where.assignedStaffId = assignedStaffId;
  }

  const filters = {
    ...(query ? { q: query } : {}),
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(assignedStaffId ? { assignedStaffId } : {}),
  };
  const total = prisma.placementRequest.count();
  const [
    requests,
    totalCount,
    filteredCount,
    newCount,
    activeCount,
    urgentCount,
  ] = await Promise.all([
    prisma.placementRequest.findMany({
      where,
      skip: pagination.skip,
      take: pagination.take,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      select: {
        id: true,
        assignedStaffId: true,
        assignedStaff: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        availability: true,
        createdAt: true,
        description: true,
        locationPreference: true,
        notes: true,
        priority: true,
        remotePreference: true,
        requestedOpportunityTypes: true,
        requestedSpecialties: true,
        status: true,
        studentProfile: {
          select: {
            school: true,
            gradeYear: true,
            city: true,
            state: true,
            country: true,
            resumes: {
              take: 1,
              select: {
                id: true,
              },
            },
            user: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        title: true,
        updatedAt: true,
        urgency: true,
      },
    }),
    total,
    Object.keys(filters).length
      ? prisma.placementRequest.count({ where })
      : total,
    prisma.placementRequest.count({
      where: {
        status: "NEW",
      },
    }),
    prisma.placementRequest.count({
      where: {
        status: {
          notIn: ["PLACED", "CLOSED"],
        },
      },
    }),
    prisma.placementRequest.count({
      where: {
        priority: "URGENT",
        status: {
          notIn: ["PLACED", "CLOSED"],
        },
      },
    }),
  ]);
  const totalPages = getTotalPages(filteredCount, pagination.pageSize);
  if (page > totalPages) {
    redirect(
      buildPageHref({
        page: totalPages,
        pathname: activeHref,
        searchParams: filters,
      }),
    );
  }
  const currentUser = await prisma.user.findUnique({
    where: {
      clerkUserId: access.userId,
    },
    select: {
      id: true,
    },
  });
  const feedbackByRequestAndType = new Map(
    currentUser
      ? (
          await prisma.feedback.findMany({
            where: {
              authorId: currentUser.id,
              entityId: {
                in: requests.map((request) => request.id),
              },
              entityType: "PLACEMENT_REQUEST",
              feedbackType: {
                in: ["STAFF_MATCH_QUALITY", "STAFF_PLACEMENT_DIFFICULTY"],
              },
            },
            select: {
              entityId: true,
              feedbackType: true,
              notes: true,
              rating: true,
            },
          })
        ).map((feedback) => [
          `${feedback.entityId}:${feedback.feedbackType}`,
          feedback,
        ])
      : [],
  );
  const commentsFor = await getRecordCommentLookup(
    "PLACEMENT_REQUEST",
    requests,
  );
  const requestsWithThreads = requests.map((request) => ({
    ...request,
    matchQualityFeedback:
      feedbackByRequestAndType.get(`${request.id}:STAFF_MATCH_QUALITY`) ?? null,
    placementDifficultyFeedback:
      feedbackByRequestAndType.get(
        `${request.id}:STAFF_PLACEMENT_DIFFICULTY`,
      ) ?? null,
    commentThread: commentsFor(request.id),
  }));
  const redirectTo = buildPageHref({
    page,
    pathname: activeHref,
    searchParams: filters,
  });

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Placement queue"
        title={title}
        description={description}
      />

      <StatGroup>
        <StatCard
          helper="All personalized placement requests."
          label="Total requests"
          value={totalCount.toString()}
        />
        <StatCard
          helper="Requests waiting for assignment or triage."
          label="New"
          value={newCount.toString()}
        />
        <StatCard
          helper="Requests not yet placed or closed."
          label="Active"
          value={activeCount.toString()}
        />
        <StatCard
          helper="Active requests marked urgent."
          label="Urgent"
          value={urgentCount.toString()}
        />
      </StatGroup>

      <section className="workspace-panel">
        <p
          id="placement-query-help"
          className="mb-3 text-sm text-muted-foreground"
        >
          Search by student, school, request title or description.
        </p>
        <form key={redirectTo} className="workspace-filters">
          <label className="text-sm font-medium text-foreground">
            Search
            <input
              className="workspace-field mt-2"
              defaultValue={query}
              name="q"
              placeholder="Student or school"
              aria-describedby="placement-query-help"
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Status
            <select
              className="workspace-field mt-2"
              defaultValue={status}
              name="status"
            >
              <option value="">Any status</option>
              {placementRequestStatusOptions.map((option) => (
                <option key={option} value={option}>
                  {formatEnumLabel(option)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Priority
            <select
              className="workspace-field mt-2"
              defaultValue={priority}
              name="priority"
            >
              <option value="">Any priority</option>
              {placementRequestPriorityOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Assignee
            <select
              className="workspace-field mt-2"
              defaultValue={assignedStaffId}
              name="assignedStaffId"
            >
              <option value="">Any assignee</option>
              {staffUsers.map((staffUser) => (
                <option key={staffUser.id} value={staffUser.id}>
                  {[staffUser.firstName, staffUser.lastName]
                    .filter(Boolean)
                    .join(" ") || staffUser.email}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-3">
            <button className="workspace-action" type="submit">
              Apply
            </button>
            <Link className="workspace-secondary" href={activeHref}>
              Clear
            </Link>
          </div>
        </form>
      </section>

      <PlacementRequestQueue
        redirectTo={redirectTo}
        requests={requestsWithThreads as PlacementRequestQueueItem[]}
        staffUsers={staffUsers}
      />
      <PaginationControls
        page={page}
        pathname={activeHref}
        searchParams={filters}
        totalCount={filteredCount}
        totalPages={totalPages}
      />
    </div>
  );
}
