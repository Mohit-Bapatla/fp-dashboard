import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import {
  PlacementRequestQueue,
  type PlacementRequestQueueItem,
} from "@/components/placement-requests/placement-request-queue";
import { Prisma } from "@/generated/prisma/client";
import type { PlacementRequestStatus } from "@/generated/prisma/enums";
import { getRecordCommentThread } from "@/lib/comments/record-comments";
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
    q?: string;
    status?: string;
  };
  title: string;
};

function buildRedirectTo({
  assignedStaffId,
  basePath,
  priority,
  query,
  status,
}: {
  assignedStaffId: string;
  basePath: string;
  priority: string;
  query: string;
  status: string;
}) {
  const params = new URLSearchParams();

  if (query) {
    params.set("q", query);
  }

  if (status) {
    params.set("status", status);
  }

  if (priority) {
    params.set("priority", priority);
  }

  if (assignedStaffId) {
    params.set("assignedStaffId", assignedStaffId);
  }

  const search = params.toString();

  return search ? `${basePath}?${search}` : basePath;
}

export async function PlacementRequestQueuePage({
  activeHref,

  description,
  searchParams,
  title,
}: PlacementRequestQueuePageProps) {
  const access = await assertPlacementQueueAccess();

  const query = searchParams.q?.trim() ?? "";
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

  const [requests, totalCount, newCount, activeCount, urgentCount] =
    await Promise.all([
      prisma.placementRequest.findMany({
        where,
        orderBy: [
          {
            updatedAt: "desc",
          },
        ],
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
      prisma.placementRequest.count(),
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
  const requestsWithThreads = await Promise.all(
    requests.map(async (request) => ({
      ...request,
      matchQualityFeedback:
        feedbackByRequestAndType.get(`${request.id}:STAFF_MATCH_QUALITY`) ??
        null,
      placementDifficultyFeedback:
        feedbackByRequestAndType.get(
          `${request.id}:STAFF_PLACEMENT_DIFFICULTY`,
        ) ?? null,
      commentThread: await getRecordCommentThread({
        entityId: request.id,
        entityType: "PLACEMENT_REQUEST",
      }),
    })),
  );
  const redirectTo = buildRedirectTo({
    assignedStaffId,
    basePath: activeHref,
    priority,
    query,
    status,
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
        <form className="workspace-filters">
          <label className="text-sm font-medium text-foreground">
            Search
            <input
              className="workspace-field mt-2"
              defaultValue={query}
              name="q"
              placeholder="Search student, school, title, or notes"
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
    </div>
  );
}
