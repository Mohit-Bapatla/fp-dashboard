import { visibleOutreachTaskScope } from "../task-scope";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import { PaginationControls } from "@/components/dashboard/pagination-controls";
import {
  NewOutreachTaskForm,
  StaffOutreachTaskList,
  type StaffOutreachTaskItem,
} from "@/components/staff/staff-outreach-task-list";
import { Prisma } from "@/generated/prisma/client";
import type { OutreachTaskStatus } from "@/generated/prisma/enums";
import { getRecordCommentThread } from "@/lib/comments/record-comments";
import { prisma } from "@/lib/db/prisma";
import { getPageParam, getPagination, getTotalPages } from "@/lib/pagination";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";
import {
  formatEnumLabel,
  isOutreachTaskPriority,
  isOutreachTaskStatus,
  type OutreachTaskPriority,
  outreachTaskPriorityOptions,
  outreachTaskStatusOptions,
} from "@/lib/staff/crm-validation";

type StaffTasksPageProps = {
  searchParams: Promise<{
    assignedToId?: string;
    page?: string;
    priority?: string;
    status?: string;
    view?: string;
  }>;
};

const taskViews = [
  "all",
  "mine",
  "due-soon",
  "overdue",
  "blocked",
  "completed",
] as const;

type TaskView = (typeof taskViews)[number];

function isTaskView(value: string | undefined): value is TaskView {
  return taskViews.includes(value as TaskView);
}

function getDateBounds() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const dueSoonEnd = new Date(today);
  dueSoonEnd.setDate(dueSoonEnd.getDate() + 8);

  return {
    dueSoonEnd,
    today,
    tomorrow,
  };
}

function getUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return name || user.email;
}

function buildRedirectTo({
  assignedToId,
  priority,
  status,
  view,
}: {
  assignedToId: string;
  priority: string;
  status: string;
  view: TaskView;
}) {
  const params = new URLSearchParams();

  if (view !== "all") {
    params.set("view", view);
  }

  if (status) {
    params.set("status", status);
  }

  if (priority) {
    params.set("priority", priority);
  }

  if (assignedToId) {
    params.set("assignedToId", assignedToId);
  }

  const search = params.toString();

  return search ? `/dashboard/staff/tasks?${search}` : "/dashboard/staff/tasks";
}

function buildViewHref({
  priority,
  status,
  view,
}: {
  priority: string;
  status: string;
  view: TaskView;
}) {
  return buildRedirectTo({
    assignedToId: "",
    priority,
    status,
    view,
  });
}

function applyViewFilter({
  currentUserId,
  dueSoonEnd,
  today,
  view,
  where,
}: {
  currentUserId: string | null;
  dueSoonEnd: Date;
  today: Date;
  view: TaskView;
  where: Prisma.OutreachTaskWhereInput;
}) {
  if (view === "mine") {
    where.assignedToId = currentUserId ?? "__missing_current_user__";
  }

  if (view === "due-soon") {
    where.dueAt = {
      gte: today,
      lt: dueSoonEnd,
    };
  }

  if (view === "overdue") {
    where.dueAt = {
      lt: today,
    };
  }

  if (view === "blocked") {
    where.status = "BLOCKED";
  }

  if (view === "completed") {
    where.status = "COMPLETED";
  }
}

export default async function StaffTasksPage({
  searchParams,
}: StaffTasksPageProps) {
  const { userId } = await assertPlacementQueueAccess();
  const params = await searchParams;
  const view = isTaskView(params.view) ? params.view : "all";
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  const status =
    params.status && isOutreachTaskStatus(params.status) ? params.status : "";
  const priority =
    params.priority && isOutreachTaskPriority(params.priority)
      ? params.priority
      : "";
  const { dueSoonEnd, today } = getDateBounds();

  const [currentUser, organizations, contacts, staffUsers, placementRequests] =
    await Promise.all([
      prisma.user.findUnique({
        where: {
          clerkUserId: userId,
        },
        select: {
          id: true,
        },
      }),
      prisma.partnerOrganization.findMany({
        where: { isSystemPlaceholder: false },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.outreachContact.findMany({
        where: { organization: { isSystemPlaceholder: false } },
        orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
        select: {
          id: true,
          firstName: true,
          lastName: true,
          organizationId: true,
          organization: { select: { name: true } },
        },
      }),
      prisma.user.findMany({
        where: { role: { in: ["STAFF", "ADMIN", "SUPER_ADMIN"] } },
        orderBy: [{ firstName: "asc" }, { email: "asc" }],
        select: { id: true, email: true, firstName: true, lastName: true },
      }),
      prisma.placementRequest.findMany({
        where: { status: { notIn: ["PLACED", "CLOSED"] } },
        orderBy: { updatedAt: "desc" },
        take: 100,
        select: {
          id: true,
          title: true,
          studentProfile: {
            select: {
              user: {
                select: {
                  email: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      }),
    ]);
  const staffIds = new Set(staffUsers.map((user) => user.id));
  const assignedToId =
    params.assignedToId && staffIds.has(params.assignedToId)
      ? params.assignedToId
      : "";
  const currentUserId = currentUser?.id ?? null;
  const where: Prisma.OutreachTaskWhereInput = {
    ...visibleOutreachTaskScope,
  };

  applyViewFilter({
    currentUserId,
    dueSoonEnd,
    today,
    view,
    where,
  });

  if (view === "due-soon" || view === "overdue") {
    where.status =
      status && status !== "COMPLETED"
        ? (status as OutreachTaskStatus)
        : {
            not: "COMPLETED",
          };
  } else if (status && view !== "blocked" && view !== "completed") {
    where.status = status as OutreachTaskStatus;
  }

  if (priority) {
    where.priority = priority as OutreachTaskPriority;
  }

  if (assignedToId && view !== "mine") {
    where.assignedToId = assignedToId;
  }

  const [
    tasks,
    filteredCount,
    totalCount,
    myCount,
    dueSoonCount,
    overdueCount,
    blockedCount,
    completedCount,
  ] = await Promise.all([
    prisma.outreachTask.findMany({
      where,
      orderBy: [{ dueAt: "asc" }, { updatedAt: "desc" }],
      skip: pagination.skip,
      take: pagination.take,
      select: {
        id: true,
        assignedToId: true,
        assignedTo: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
        completedAt: true,
        contactId: true,
        contact: { select: { firstName: true, lastName: true } },
        description: true,
        dueAt: true,
        notes: true,
        partnerOrganizationId: true,
        partnerOrganization: { select: { name: true } },
        placementRequestId: true,
        placementRequest: { select: { title: true } },
        priority: true,
        status: true,
        title: true,
      },
    }),
    prisma.outreachTask.count({
      where,
    }),
    prisma.outreachTask.count({ where: visibleOutreachTaskScope }),
    currentUserId
      ? prisma.outreachTask.count({
          where: {
            ...visibleOutreachTaskScope,
            assignedToId: currentUserId,
            status: {
              not: "COMPLETED",
            },
          },
        })
      : Promise.resolve(0),
    prisma.outreachTask.count({
      where: {
        ...visibleOutreachTaskScope,
        dueAt: {
          gte: today,
          lt: dueSoonEnd,
        },
        status: {
          not: "COMPLETED",
        },
      },
    }),
    prisma.outreachTask.count({
      where: {
        ...visibleOutreachTaskScope,
        dueAt: {
          lt: today,
        },
        status: {
          not: "COMPLETED",
        },
      },
    }),
    prisma.outreachTask.count({
      where: {
        ...visibleOutreachTaskScope,
        status: "BLOCKED",
      },
    }),
    prisma.outreachTask.count({
      where: {
        ...visibleOutreachTaskScope,
        status: "COMPLETED",
      },
    }),
  ]);
  const totalPages = getTotalPages(filteredCount, pagination.pageSize);
  const redirectTo = buildRedirectTo({
    assignedToId: view === "mine" ? "" : assignedToId,
    priority,
    status,
    view,
  });
  const tasksWithThreads = await Promise.all(
    tasks.map(async (task) => ({
      ...task,
      commentThread: await getRecordCommentThread({
        entityId: task.id,
        entityType: "OUTREACH_TASK",
      }),
    })),
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Staff workspace"
        title="Tasks"
        description="Check your assignments, adjust due dates and follow up on blocked tasks."
      />

      <nav
        aria-label="Task views"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6"
      >
        <TaskViewCard
          active={view === "all"}
          helper="Every staff-visible task."
          href={buildViewHref({ priority, status, view: "all" })}
          label="All"
          value={totalCount}
        />
        <TaskViewCard
          active={view === "mine"}
          helper="Open tasks assigned to you."
          href={buildViewHref({ priority, status, view: "mine" })}
          label="My tasks"
          value={myCount}
        />
        <TaskViewCard
          active={view === "due-soon"}
          helper="Open tasks due in the next 7 days."
          href={buildViewHref({ priority, status, view: "due-soon" })}
          label="Next 7 days"
          value={dueSoonCount}
        />
        <TaskViewCard
          active={view === "overdue"}
          helper="Open tasks past their due date."
          href={buildViewHref({ priority, status, view: "overdue" })}
          label="Overdue"
          value={overdueCount}
        />
        <TaskViewCard
          active={view === "blocked"}
          helper="Tasks currently blocked."
          href={buildViewHref({ priority, status, view: "blocked" })}
          label="Blocked"
          value={blockedCount}
        />
        <TaskViewCard
          active={view === "completed"}
          helper="Finished task records."
          href={buildViewHref({ priority, status, view: "completed" })}
          label="Completed"
          value={completedCount}
        />
      </nav>

      <section className="workspace-panel">
        <form className="workspace-filters">
          <input name="view" type="hidden" value={view} />
          <label className="text-sm font-medium text-foreground">
            Status
            <select
              className="workspace-field mt-2"
              defaultValue={status}
              name="status"
            >
              <option value="">Any status</option>
              {outreachTaskStatusOptions.map((option) => (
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
              {outreachTaskPriorityOptions.map((option) => (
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
              defaultValue={view === "mine" ? "" : assignedToId}
              disabled={view === "mine"}
              name="assignedToId"
            >
              <option value="">Anyone</option>
              {staffUsers.map((staffUser) => (
                <option key={staffUser.id} value={staffUser.id}>
                  {getUserName(staffUser)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-3">
            <button className="workspace-secondary" type="submit">
              Apply
            </button>
            <Link
              prefetch={false}
              className="workspace-secondary"
              href="/dashboard/staff/tasks"
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      <NewOutreachTaskForm
        contacts={contacts}
        createDescription="Create a staff task with an owner, due date, priority, notes, and optional partner or placement request links."
        createTitle="Create staff task"
        organizations={organizations}
        placementRequests={placementRequests}
        redirectTo={redirectTo}
        staffUsers={staffUsers}
      />

      <StaffOutreachTaskList
        contacts={contacts}
        organizations={organizations}
        placementRequests={placementRequests}
        redirectTo={redirectTo}
        staffUsers={staffUsers}
        tasks={tasksWithThreads as StaffOutreachTaskItem[]}
      />
      <PaginationControls
        page={page}
        pathname="/dashboard/staff/tasks"
        searchParams={{
          ...(view !== "all" ? { view } : {}),
          ...(status ? { status } : {}),
          ...(priority ? { priority } : {}),
          ...(assignedToId && view !== "mine" ? { assignedToId } : {}),
        }}
        totalCount={filteredCount}
        totalPages={totalPages}
      />
    </div>
  );
}

function TaskViewCard({
  active,
  helper,
  href,
  label,
  value,
}: {
  active: boolean;
  helper: string;
  href: string;
  label: string;
  value: number;
}) {
  return (
    <Link
      className={
        active
          ? "workspace-action justify-between px-3"
          : "workspace-secondary justify-between px-3"
      }
      aria-current={active ? "page" : undefined}
      title={helper}
      href={href}
      prefetch={false}
    >
      {label} <strong>{value}</strong>
      <span className="sr-only">{helper}</span>
    </Link>
  );
}
