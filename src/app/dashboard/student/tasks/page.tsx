import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { ListChecks, UserRound } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/dashboard/empty-state";
import {
  StudentApplicationTaskList,
  type StudentApplicationTaskListItem,
} from "@/components/student/student-application-task-list";
import { StudentCustomTaskForm } from "@/components/student/student-custom-task-form";
import type { ApplicationTaskType } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db/prisma";
import {
  applicationTaskTypes,
  filterApplicationTasks,
  formatApplicationTaskType,
  groupApplicationTasks,
  taskCompletionFilters,
  taskDueFilters,
  type TaskCompletionFilter,
  type TaskDueFilter,
} from "@/lib/student/application-tasks";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getStudentNotificationPreference } from "@/lib/student/notification-preferences";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

type StudentTasksPageProps = {
  searchParams: Promise<{
    applicationId?: string;
    completion?: string;
    due?: string;
    type?: string;
  }>;
};

function selectedTaskType(value: string | undefined) {
  return applicationTaskTypes.includes(value as ApplicationTaskType)
    ? (value as ApplicationTaskType)
    : undefined;
}

function selectedDueFilter(value: string | undefined): TaskDueFilter {
  return taskDueFilters.includes(value as TaskDueFilter)
    ? (value as TaskDueFilter)
    : "ALL";
}

function selectedCompletionFilter(
  value: string | undefined,
): TaskCompletionFilter {
  return taskCompletionFilters.includes(value as TaskCompletionFilter)
    ? (value as TaskCompletionFilter)
    : "ALL";
}

export default async function StudentTasksPage({
  searchParams,
}: StudentTasksPageProps) {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(user.studentProfile);

  if (!profile) {
    return (
      <div className="space-y-6">
        <DashboardHeading title="Tasks" />
        <EmptyState
          description="Complete your student profile before creating application workspaces and private tasks."
          icon={UserRound}
          title="Complete your profile first"
        />
        <Link
          prefetch={false}
          className="workspace-action"
          href="/dashboard/student/onboarding"
        >
          Go to onboarding
        </Link>
      </div>
    );
  }

  const params = await searchParams;
  const [applications, tasks, notificationPreference] = await Promise.all([
    prisma.application.findMany({
      where: { studentProfileId: profile.id },
      orderBy: { lastActivityAt: "desc" },
      select: {
        id: true,
        opportunity: {
          select: {
            studentOrganizationName: true,
            title: true,
            organization: { select: { name: true } },
          },
        },
      },
    }),
    prisma.applicationTask.findMany({
      where: {
        application: {
          studentProfileId: profile.id,
        },
      },
      orderBy: [{ dueAt: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        applicationId: true,
        completedAt: true,
        createdAt: true,
        description: true,
        dueAt: true,
        id: true,
        required: true,
        sortOrder: true,
        source: true,
        status: true,
        studentControlled: true,
        title: true,
        type: true,
        updatedAt: true,
        application: {
          select: {
            status: true,
            opportunityId: true,
            opportunity: {
              select: {
                studentOrganizationName: true,
                title: true,
                organization: { select: { name: true } },
              },
            },
          },
        },
      },
    }),
    getStudentNotificationPreference(profile.id),
  ]);
  const applicationIds = new Set(
    applications.map((application) => application.id),
  );
  const applicationId =
    params.applicationId && applicationIds.has(params.applicationId)
      ? params.applicationId
      : undefined;
  const type = selectedTaskType(params.type);
  const due = selectedDueFilter(params.due);
  const completion = selectedCompletionFilter(params.completion);
  const now = new Date();
  const taskItems: StudentApplicationTaskListItem[] = tasks.map((task) => ({
    applicationId: task.applicationId,
    applicationStatus: task.application.status,
    completedAt: task.completedAt,
    createdAt: task.createdAt,
    description: task.description,
    dueAt: task.dueAt,
    id: task.id,
    opportunityId: task.application.opportunityId,
    opportunityTitle: task.application.opportunity.title,
    organizationName:
      task.application.opportunity.studentOrganizationName ??
      task.application.opportunity.organization.name,
    required: task.required,
    sortOrder: task.sortOrder,
    source: task.source,
    status: task.status,
    studentControlled: task.studentControlled,
    title: task.title,
    type: task.type,
    updatedAt: task.updatedAt,
  }));
  const filteredTasks = filterApplicationTasks(
    taskItems,
    { applicationId, completion, due, type },
    now,
    notificationPreference.timezone,
  );
  const groups = groupApplicationTasks(
    filteredTasks,
    now,
    notificationPreference.timezone,
  );
  const applicationOptions = applications.map((application) => ({
    id: application.id,
    label: `${application.opportunity.title} - ${
      application.opportunity.studentOrganizationName ??
      application.opportunity.organization.name
    }`,
  }));

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Application action plan"
        title="Tasks"
        description="Complete required application steps, resolve blockers, and keep private tasks organized by due date."
      >
        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 px-4 py-3">
          <ListChecks aria-hidden="true" className="h-5 w-5 text-primary" />
          <div>
            <p className="text-sm font-semibold text-foreground">
              {filteredTasks.length} visible
            </p>
            <p className="text-xs text-muted-foreground">
              {tasks.length} total tasks
            </p>
          </div>
        </div>
      </DashboardHeading>

      {applications.length > 0 ? (
        <details
          className="workspace-panel workspace-disclosure"
          open={Boolean(
            applicationId || type || due !== "ALL" || completion !== "ALL",
          )}
        >
          <summary>Filter tasks</summary>
          <form className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <FilterLabel label="Application">
              <select
                className="workspace-field mt-2"
                defaultValue={applicationId ?? ""}
                name="applicationId"
              >
                <option value="">All applications</option>
                {applicationOptions.map((application) => (
                  <option key={application.id} value={application.id}>
                    {application.label}
                  </option>
                ))}
              </select>
            </FilterLabel>
            <FilterLabel label="Task type">
              <select
                className="workspace-field mt-2"
                defaultValue={type ?? ""}
                name="type"
              >
                <option value="">All task types</option>
                {applicationTaskTypes.map((taskType) => (
                  <option key={taskType} value={taskType}>
                    {formatApplicationTaskType(taskType)}
                  </option>
                ))}
              </select>
            </FilterLabel>
            <FilterLabel label="Due date">
              <select
                className="workspace-field mt-2"
                defaultValue={due}
                name="due"
              >
                <option value="ALL">Any due date</option>
                <option value="OVERDUE">Overdue</option>
                <option value="TODAY">Today</option>
                <option value="THIS_WEEK">This week</option>
                <option value="LATER">Later or no date</option>
              </select>
            </FilterLabel>
            <FilterLabel label="Completion">
              <select
                className="workspace-field mt-2"
                defaultValue={completion}
                name="completion"
              >
                <option value="ALL">Any status</option>
                <option value="OPEN">Open</option>
                <option value="COMPLETED">Completed or skipped</option>
                <option value="BLOCKED">Blocked</option>
              </select>
            </FilterLabel>
            <div className="flex flex-wrap gap-3 md:col-span-2 xl:col-span-4">
              <button className="workspace-action" type="submit">
                Apply filters
              </button>
              <Link
                prefetch={false}
                className="workspace-secondary"
                href="/dashboard/student/tasks"
              >
                Clear filters
              </Link>
            </div>
          </form>
        </details>
      ) : null}

      {applications.length > 0 ? (
        <details className="workspace-panel workspace-disclosure">
          <summary>Add a private task</summary>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Custom task titles and descriptions remain inside your application
            workspace and are not included in audit logs.
          </p>
          <StudentCustomTaskForm applications={applicationOptions} />
        </details>
      ) : null}

      {applications.length === 0 ? (
        <EmptyState
          action={{
            href: "/dashboard/student/opportunities",
            label: "Explore opportunities",
          }}
          description="Start an application from Opportunities or Saved to see your tasks here."
          icon={ListChecks}
          title="No application tasks yet"
        />
      ) : filteredTasks.length === 0 ? (
        <section className="space-y-4 rounded-xl border border-dashed border-border bg-background p-6 text-center">
          <h2 className="workspace-title">No tasks match these filters</h2>
          <p className="text-sm text-muted-foreground">
            Clear the filters to return to your complete application plan.
          </p>
          <Link
            prefetch={false}
            className="workspace-secondary"
            href="/dashboard/student/tasks"
          >
            Clear filters
          </Link>
        </section>
      ) : (
        <StudentApplicationTaskList
          groups={groups}
          now={now}
          timezone={notificationPreference.timezone}
        />
      )}
    </div>
  );
}

function FilterLabel({
  children,
  label,
}: {
  children: React.ReactElement<{ className?: string }>;
  label: string;
}) {
  return (
    <label className="block text-sm font-medium text-foreground">
      {label}
      {children}
    </label>
  );
}
