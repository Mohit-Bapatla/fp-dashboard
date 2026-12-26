import { ArrowRight, CalendarDays, CheckCircle2 } from "lucide-react";
import styles from "./task-plan.module.css";
import Link from "next/link";

import { StudentTaskControls } from "@/components/student/student-task-controls";
import type {
  ApplicationStatus,
  ApplicationTaskStatus,
  ApplicationTaskType,
} from "@/generated/prisma/enums";
import {
  formatApplicationTaskStatus,
  formatApplicationTaskType,
  getApplicationTaskHref,
  getTaskWhyItMatters,
  requiresAuthoritativeApplicationAction,
  type ApplicationTaskGroups,
  type ApplicationTaskLike,
} from "@/lib/student/application-tasks";
import { canSubmitExistingApplication } from "@/lib/student/application-workspace";
import { cn } from "@/lib/utils";

export type StudentApplicationTaskListItem = ApplicationTaskLike & {
  applicationStatus: ApplicationStatus;
  opportunityId: string;
  opportunityTitle: string;
  organizationName: string;
  type: ApplicationTaskType;
  status: ApplicationTaskStatus;
};

type StudentApplicationTaskListProps = {
  groups: ApplicationTaskGroups<StudentApplicationTaskListItem>;
  paginated?: boolean;
  now: Date;
  timezone?: string;
  inWorkspace?: boolean;
};

const sections: Array<{
  key: keyof ApplicationTaskGroups<StudentApplicationTaskListItem>;
  title: string;
  description: string;
}> = [
  {
    key: "overdue",
    title: "Overdue",
    description: "Actions whose due dates have passed.",
  },
  {
    key: "today",
    title: "Today",
    description: "Actions due today.",
  },
  {
    key: "thisWeek",
    title: "This week",
    description: "Actions due during the next seven days.",
  },
  {
    key: "later",
    title: "Later",
    description: "Future actions and tasks without a due date.",
  },
  {
    key: "completed",
    title: "Completed",
    description: "Completed and intentionally skipped tasks.",
  },
];

export function StudentApplicationTaskList({
  groups,
  now,
  timezone = "UTC",
  inWorkspace = false,
  paginated = false,
}: StudentApplicationTaskListProps) {
  const GroupHeading = inWorkspace ? "h3" : "h2";
  if (!sections.some(({ key }) => groups[key].length)) {
    return (
      <p className="text-sm text-muted-foreground">
        No tasks yet. Open the task manager to add a private task.
      </p>
    );
  }
  return (
    <div className={styles.plan}>
      {sections.map((section) => {
        const tasks = groups[section.key];
        if (!tasks.length) return null;
        return (
          <section
            aria-labelledby={`tasks-${section.key}`}
            key={section.key}
            data-period={section.key}
          >
            <header>
              <GroupHeading id={`tasks-${section.key}`}>
                {section.title}{" "}
                <span>
                  ({tasks.length}
                  {paginated ? " on this page" : ""})
                </span>
              </GroupHeading>
              <p>{section.description}</p>
            </header>
            <div>
              {tasks.map((task) => (
                <TaskCard
                  inWorkspace={inWorkspace}
                  showReason={section.key === "later"}
                  key={task.id}
                  now={now}
                  task={task}
                  timezone={timezone}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function TaskCard({
  inWorkspace,
  showReason,
  now,
  task,
  timezone,
}: {
  now: Date;
  task: StudentApplicationTaskListItem;
  timezone: string;
  inWorkspace: boolean;
  showReason: boolean;
}) {
  const TaskHeading = inWorkspace ? "h4" : "h3";
  const href = getApplicationTaskHref(task, task.opportunityId);
  const requiresSubmission = requiresAuthoritativeApplicationAction(task.type);
  const dueAtValue = task.dueAt?.toISOString().slice(0, 10) ?? null;
  const finished = task.status === "COMPLETE" || task.status === "SKIPPED";
  const action = href.endsWith("#resume")
    ? "Manage résumés"
    : href.endsWith("/apply")
      ? finished
        ? "View application"
        : "Open application"
      : href.includes("#task-")
        ? "View in plan"
        : "Review opportunity";
  const type = formatApplicationTaskType(task.type);
  const normalized = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[.?!]+$/, "");

  return (
    <article className={styles.task} id={`task-${task.id}`} tabIndex={-1}>
      <div className={styles.context}>
        <span
          className={cn("workspace-badge", getStatusClassName(task.status))}
        >
          {task.status === "COMPLETE" && <CheckCircle2 size={15} aria-hidden />}
          {formatApplicationTaskStatus(task.status)}
        </span>
        <span>
          {task.required ? "Required" : "Optional"}
          {normalized(type) !== normalized(task.title) && <> · {type}</>}
        </span>
        <span className={styles.due} data-finished={finished || undefined}>
          <CalendarDays aria-hidden size={16} />
          {task.dueAt ? "Due " : ""}
          {formatDueDate(task.dueAt)}
        </span>
      </div>
      <TaskHeading>{task.title}</TaskHeading>
      {!inWorkspace && (
        <p className={styles.host}>
          {task.opportunityTitle} · {task.organizationName}
        </p>
      )}
      {task.description && (
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
          {task.description}
        </p>
      )}
      {showReason && (
        <p className={styles.reason}>
          {getTaskWhyItMatters(task, now, timezone)}
        </p>
      )}
      {(!inWorkspace || !href.endsWith(`#task-${task.id}`)) && (
        <Link
          className={
            requiresSubmission &&
            task.status !== "COMPLETE" &&
            task.status !== "SKIPPED"
              ? "workspace-action mt-3"
              : "workspace-link"
          }
          prefetch={false}
          href={href}
        >
          {action} <span className="sr-only">for {task.title}</span>
          <ArrowRight aria-hidden size={16} />
        </Link>
      )}
      <StudentTaskControls
        completionRequiresApplicationAction={requiresSubmission}
        customTaskEditable={
          task.source === "STUDENT" &&
          task.type === "CUSTOM" &&
          Boolean(task.studentControlled) &&
          canSubmitExistingApplication(task.applicationStatus)
        }
        description={task.description ?? null}
        dueAt={dueAtValue}
        required={task.required}
        status={task.status}
        taskId={task.id}
        opportunityTitle={task.opportunityTitle}
        title={task.title}
      />
    </article>
  );
}

function formatDueDate(value: Date | null) {
  if (!value) return "No due date";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(value);
}

function getStatusClassName(status: ApplicationTaskStatus) {
  switch (status) {
    case "COMPLETE":
      return "workspace-positive";
    case "BLOCKED":
      return "workspace-caution";
    case "IN_PROGRESS":
      return "workspace-info";
    case "SKIPPED":
      return "workspace-neutral";
    default:
      return "border-border bg-muted/40 text-muted-foreground";
  }
}
