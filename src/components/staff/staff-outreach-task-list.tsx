import { SubmitAction } from "@/components/dashboard/submit-action";
import { Search } from "lucide-react";

import { saveOutreachTask } from "@/app/dashboard/staff/crm-actions";
import { RecordCommentThread } from "@/components/comments/record-comment-thread";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  OutreachTaskPriorityBadge,
  OutreachTaskStatusBadge,
} from "@/components/staff/crm-badges";
import type { OutreachTaskStatus } from "@/generated/prisma/enums";
import type { RecordCommentThread as RecordCommentThreadData } from "@/lib/comments/record-comments";
import {
  formatDateInput,
  formatEnumLabel,
  type OutreachTaskPriority,
  outreachTaskPriorityOptions,
  outreachTaskStatusOptions,
} from "@/lib/staff/crm-validation";

export type StaffUserOption = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
};

export type StaffTaskContactOption = {
  id: string;
  firstName: string;
  lastName: string | null;
  organizationId: string;
  organization: {
    name: string;
  };
};

export type StaffTaskOrganizationOption = {
  id: string;
  name: string;
};

export type StaffPlacementRequestOption = {
  id: string;
  title: string;
  studentProfile: {
    user: {
      email: string;
      firstName: string | null;
      lastName: string | null;
    };
  };
};

export type StaffOutreachTaskItem = {
  id: string;
  assignedToId: string | null;
  assignedTo: StaffUserOption | null;
  completedAt: Date | null;
  contactId: string | null;
  contact: {
    firstName: string;
    lastName: string | null;
  } | null;
  description: string | null;
  dueAt: Date | null;
  notes: string | null;
  partnerOrganizationId: string | null;
  partnerOrganization: {
    name: string;
  } | null;
  placementRequestId: string | null;
  placementRequest: {
    title: string;
  } | null;
  priority: OutreachTaskPriority;
  status: OutreachTaskStatus;
  title: string;
  commentThread?: RecordCommentThreadData;
};

type StaffOutreachTaskListProps = {
  createDescription?: string;
  createTitle?: string;
  contacts: StaffTaskContactOption[];
  organizations: StaffTaskOrganizationOption[];
  placementRequests: StaffPlacementRequestOption[];
  redirectTo: string;
  staffUsers: StaffUserOption[];
  tasks: StaffOutreachTaskItem[];
};

function formatDate(value: Date | null) {
  if (!value) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

function getUserName(
  user: StaffUserOption | StaffPlacementRequestOption["studentProfile"]["user"],
) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return name || user.email;
}

function getContactName(contact: {
  firstName: string;
  lastName: string | null;
}) {
  return [contact.firstName, contact.lastName].filter(Boolean).join(" ");
}

function TaskForm({
  contacts,
  organizations,
  placementRequests,
  redirectTo,
  staffUsers,
  task,
}: {
  contacts: StaffTaskContactOption[];
  organizations: StaffTaskOrganizationOption[];
  placementRequests: StaffPlacementRequestOption[];
  redirectTo: string;
  staffUsers: StaffUserOption[];
  task?: StaffOutreachTaskItem;
}) {
  return (
    <form
      action={saveOutreachTask}
      className="grid gap-4 rounded-lg border border-border bg-background p-4 lg:grid-cols-3"
    >
      <input name="redirectTo" type="hidden" value={redirectTo} />
      {task ? <input name="taskId" type="hidden" value={task.id} /> : null}
      <label className="text-sm font-medium text-foreground lg:col-span-2">
        Task title
        <input
          className="workspace-field mt-2"
          defaultValue={task?.title ?? ""}
          name="title"
          required
        />
      </label>
      <label className="text-sm font-medium text-foreground">
        Status
        <select
          className="workspace-field mt-2"
          defaultValue={task?.status ?? "NOT_STARTED"}
          name="status"
        >
          {outreachTaskStatusOptions.map((status) => (
            <option key={status} value={status}>
              {formatEnumLabel(status)}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-foreground">
        Priority
        <select
          className="workspace-field mt-2"
          defaultValue={task?.priority ?? "NORMAL"}
          name="priority"
        >
          {outreachTaskPriorityOptions.map((priority) => (
            <option key={priority} value={priority}>
              {formatEnumLabel(priority)}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-foreground">
        Organization
        <select
          className="workspace-field mt-2"
          defaultValue={task?.partnerOrganizationId ?? ""}
          name="partnerOrganizationId"
        >
          <option value="">No organization</option>
          {organizations.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-foreground">
        Contact
        <select
          className="workspace-field mt-2"
          defaultValue={task?.contactId ?? ""}
          name="contactId"
        >
          <option value="">No contact</option>
          {contacts.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {getContactName(contact)} - {contact.organization.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-foreground">
        Assignee
        <select
          className="workspace-field mt-2"
          defaultValue={task?.assignedToId ?? ""}
          name="assignedToId"
        >
          <option value="">Unassigned</option>
          {staffUsers.map((staffUser) => (
            <option key={staffUser.id} value={staffUser.id}>
              {getUserName(staffUser)}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-foreground">
        Due date
        <input
          className="workspace-field mt-2"
          defaultValue={formatDateInput(task?.dueAt)}
          name="dueAt"
          type="date"
        />
      </label>
      <label className="text-sm font-medium text-foreground lg:col-span-2">
        Placement request
        <select
          className="workspace-field mt-2"
          defaultValue={task?.placementRequestId ?? ""}
          name="placementRequestId"
        >
          <option value="">No placement request</option>
          {task?.placementRequestId &&
            task.placementRequest &&
            !placementRequests.some(
              (request) => request.id === task.placementRequestId,
            ) && (
              <option value={task.placementRequestId}>
                {task.placementRequest.title} (currently linked)
              </option>
            )}
          {placementRequests.map((request) => (
            <option key={request.id} value={request.id}>
              {request.title} - {getUserName(request.studentProfile.user)}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-foreground lg:col-span-3">
        Description
        <textarea
          className="workspace-field mt-2 min-h-20"
          defaultValue={task?.description ?? ""}
          name="description"
        />
      </label>
      <label className="text-sm font-medium text-foreground lg:col-span-3">
        Notes
        <textarea
          className="workspace-field mt-2 min-h-20"
          defaultValue={task?.notes ?? ""}
          name="notes"
        />
      </label>
      <div className="lg:col-span-3">
        <SubmitAction pendingLabel="Saving…">
          {task ? "Save task" : "Create task"}
        </SubmitAction>
      </div>
    </form>
  );
}

export function NewOutreachTaskForm(
  props: Omit<StaffOutreachTaskListProps, "tasks">,
) {
  const {
    createDescription = "Track a follow-up, outreach step, or placement-related task.",
    createTitle = "Create outreach task",
    ...formProps
  } = props;

  return (
    <details className="workspace-disclosure workspace-panel">
      <summary>
        <span className="workspace-title">{createTitle}</span>
      </summary>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {createDescription}
      </p>
      <div className="mt-5">
        <TaskForm {...formProps} />
      </div>
    </details>
  );
}

export function StaffOutreachTaskList({
  contacts,
  organizations,
  placementRequests,
  redirectTo,
  staffUsers,
  tasks,
}: StaffOutreachTaskListProps) {
  if (tasks.length === 0) {
    return (
      <EmptyState
        description="Create a task or adjust your filters."
        icon={Search}
        title="No tasks found"
      />
    );
  }

  return (
    <div className="workspace-review-list">
      {tasks.map((task) => (
        <details className="workspace-disclosure" key={task.id}>
          <summary>
            <span className="min-w-0 flex-1 basis-56">
              <strong>{task.title}</strong>
              <span className="mt-1 block text-sm text-muted-foreground">
                {task.partnerOrganization?.name ?? "No organization"} ·{" "}
                {task.contact ? getContactName(task.contact) : "No contact"}
              </span>
            </span>
            <span className="min-w-0 flex-1 basis-40 text-sm">
              {task.assignedTo ? getUserName(task.assignedTo) : "Unassigned"}
              <span className="mt-1 block text-sm text-muted-foreground">
                {task.dueAt ? "Due " + formatDate(task.dueAt) : "No due date"}
              </span>
            </span>
            <OutreachTaskStatusBadge status={task.status} />
            <OutreachTaskPriorityBadge priority={task.priority} />
          </summary>
          <p className="text-sm text-muted-foreground">
            Placement request · {task.placementRequest?.title || "None"}
            {task.completedAt && " · Completed " + formatDate(task.completedAt)}
          </p>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <p className="text-sm font-medium text-foreground">Description</p>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {task.description || "No task description."}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <p className="text-sm font-medium text-foreground">Notes</p>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {task.notes || "No task notes yet."}
              </p>
            </div>
          </div>

          <section>
            <h2 className="workspace-title mt-5">Edit task</h2>
            <div className="mt-4">
              <TaskForm
                contacts={contacts}
                organizations={organizations}
                placementRequests={placementRequests}
                redirectTo={redirectTo}
                staffUsers={staffUsers}
                task={task}
              />
            </div>
          </section>

          {task.commentThread ? (
            <RecordCommentThread
              entityId={task.id}
              entityType="OUTREACH_TASK"
              redirectTo={redirectTo}
              thread={task.commentThread}
            />
          ) : null}
        </details>
      ))}
    </div>
  );
}
