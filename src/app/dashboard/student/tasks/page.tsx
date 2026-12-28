import { WorkspaceSelect } from "@/components/student/workspace-select";
import {
  readWorkspaceOptions,
  workspaceViewer,
} from "@/lib/student/workspace-options";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { ListChecks, UserRound } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/dashboard/empty-state";
import { StudentApplicationTaskList } from "@/components/student/student-application-task-list";
import { StudentCustomTaskForm } from "@/components/student/student-custom-task-form";
import type { ApplicationTaskType } from "@/generated/prisma/enums";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { getPageParam } from "@/lib/pagination";
import { readStudentTaskPage } from "@/lib/student/task-page";
import {
  applicationTaskTypes,
  formatApplicationTaskType,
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
    page?: string;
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
  const [applications, notificationPreference] = await Promise.all([
    readWorkspaceOptions(
      profile.id,
      { kind: "application", page: 1, search: "" },
      typeof params.applicationId === "string"
        ? params.applicationId
        : undefined,
    ),
    getStudentNotificationPreference(profile.id),
  ]);
  const viewer = workspaceViewer(userId, profile.id);
  const applicationId = applications.selected?.id;
  const type = selectedTaskType(params.type);
  const due = selectedDueFilter(params.due);
  const completion = selectedCompletionFilter(params.completion);
  const now = new Date();
  const tasks = await readStudentTaskPage({
    studentProfileId: profile.id,
    filters: { applicationId, completion, due, type },
    page: getPageParam(params.page),
    now,
    timezone: notificationPreference.timezone,
  });
  const selectedFilters = {
    ...(applicationId ? { applicationId } : {}),
    ...(type ? { type } : {}),
    ...(due === "ALL" ? {} : { due }),
    ...(completion === "ALL" ? {} : { completion }),
  };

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
              {tasks.visible} of {tasks.totalCount} matching
            </p>
            <p className="text-xs text-muted-foreground">
              {tasks.totalTasks} total tasks
            </p>
          </div>
        </div>
      </DashboardHeading>

      {applications.items.length > 0 ? (
        <details
          className="workspace-panel workspace-disclosure"
          open={Boolean(
            applicationId || type || due !== "ALL" || completion !== "ALL",
          )}
        >
          <summary>Filter tasks</summary>
          <form className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <WorkspaceSelect
              key={viewer + (applicationId ?? "")}
              initial={applications}
              viewer={viewer}
              name="applicationId"
              label="Application"
              placeholder="All applications"
            />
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

      {applications.items.length > 0 ? (
        <details className="workspace-panel workspace-disclosure">
          <summary>Add a private task</summary>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Custom task titles and descriptions remain inside your application
            workspace and are not included in audit logs.
          </p>
          <StudentCustomTaskForm
            key={viewer}
            applications={{ ...applications, selected: null }}
            viewer={viewer}
          />
        </details>
      ) : null}

      {applications.items.length === 0 ? (
        <EmptyState
          action={{
            href: "/dashboard/student/opportunities",
            label: "Explore opportunities",
          }}
          description="Start an application from Opportunities or Saved to see your tasks here."
          icon={ListChecks}
          title="No application tasks yet"
        />
      ) : tasks.totalCount === 0 ? (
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
        <div id="task-results" className="space-y-5">
          <StudentApplicationTaskList
            paginated={tasks.totalPages > 1}
            groups={tasks.groups}
            now={now}
            timezone={notificationPreference.timezone}
          />
          <PaginationControls
            page={tasks.page}
            totalCount={tasks.totalCount}
            totalPages={tasks.totalPages}
            label="Task pages"
            anchor="task-results"
            pathname="/dashboard/student/tasks"
            searchParams={selectedFilters}
          />
        </div>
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
