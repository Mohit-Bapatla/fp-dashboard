import { FileClock, Search } from "lucide-react";

import {
  assignPlacementRequest,
  updatePlacementRequestNotes,
  updatePlacementRequestPriority,
  updatePlacementRequestStatus,
} from "@/app/dashboard/placement-requests/actions";
import { RecordCommentThread } from "@/components/comments/record-comment-thread";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  FeedbackForm,
  type ExistingFeedback,
} from "@/components/feedback/feedback-form";
import { PlacementRequestStatusBadge } from "@/components/placement-requests/placement-request-status-badge";
import type {
  OpportunityType,
  PlacementRequestStatus,
} from "@/generated/prisma/enums";
import type { RecordCommentThread as RecordCommentThreadData } from "@/lib/comments/record-comments";
import {
  formatEnumLabel,
  placementRequestPriorityOptions,
  placementRequestStatusOptions,
} from "@/lib/placement-requests/validation";

export type PlacementRequestQueueItem = {
  id: string;
  assignedStaffId: string | null;
  assignedStaff: {
    email: string;
    firstName: string | null;
    lastName: string | null;
  } | null;
  availability: string[];
  createdAt: Date;
  description: string | null;
  locationPreference: string | null;
  notes: string | null;
  priority: string;
  remotePreference: string | null;
  requestedOpportunityTypes: OpportunityType[];
  requestedSpecialties: string[];
  status: PlacementRequestStatus;
  studentProfile: {
    school: string | null;
    gradeYear: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
    resumes: {
      id: string;
    }[];
    user: {
      email: string;
      firstName: string | null;
      lastName: string | null;
    };
  };
  title: string;
  updatedAt: Date;
  urgency: string | null;
  commentThread: RecordCommentThreadData;
  matchQualityFeedback: ExistingFeedback;
  placementDifficultyFeedback: ExistingFeedback;
};

export type PlacementRequestStaffOption = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
};

type PlacementRequestQueueProps = {
  requests: PlacementRequestQueueItem[];
  redirectTo: string;
  staffUsers: PlacementRequestStaffOption[];
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

function getUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return name || user.email;
}

function getLocation(request: PlacementRequestQueueItem) {
  const profileLocation = [
    request.studentProfile.city,
    request.studentProfile.state,
    request.studentProfile.country,
  ]
    .filter(Boolean)
    .join(", ");

  return request.locationPreference || profileLocation || "Not provided";
}

export function PlacementStaffOptions({
  staffUsers,
}: {
  staffUsers: PlacementRequestStaffOption[];
}) {
  const names = new Set<string>();
  const repeated = new Set<string>();
  for (const user of staffUsers) {
    const name = getUserName(user);
    if (names.has(name)) repeated.add(name);
    names.add(name);
  }

  return staffUsers.map((user) => {
    const name = getUserName(user);
    return (
      <option key={user.id} value={user.id}>
        {repeated.has(name) ? `${name} (${user.email})` : name}
      </option>
    );
  });
}

function requestSubject(request: PlacementRequestQueueItem) {
  const { user } = request.studentProfile;
  const name = getUserName(user);
  const student = name === user.email ? name : `${name} (${user.email})`;
  return `${student} · ${request.title}`;
}

function TagList({
  empty,
  label,
  values,
}: {
  empty: string;
  label: string;
  values: readonly string[];
}) {
  return (
    <div>
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      {values.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {values.map((value) => (
            <span
              className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-foreground"
              key={value}
            >
              {value}
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  );
}

export function PlacementRequestQueue({
  redirectTo,
  requests,
  staffUsers,
}: PlacementRequestQueueProps) {
  if (requests.length === 0) {
    return (
      <EmptyState
        description="No placement requests match the current filters. Clear filters or wait for students to submit new requests."
        icon={Search}
        title="No placement requests found"
      />
    );
  }

  return (
    <div className="grid gap-3">
      {requests.map((request) => (
        <details
          className="workspace-panel workspace-disclosure"
          key={request.id}
        >
          <summary>
            <span className="min-w-0 flex-1 basis-56">
              <strong>{request.title}</strong>
              <span className="mt-1 block text-xs text-muted-foreground">
                {getUserName(request.studentProfile.user)} ·{" "}
                {request.studentProfile.user.email}
              </span>
            </span>
            <span className="min-w-0 flex-1 basis-44 text-sm">
              {request.assignedStaff
                ? getUserName(request.assignedStaff)
                : "Unassigned"}
              <span className="mt-1 block text-xs text-muted-foreground">
                Updated {formatDate(request.updatedAt)}
              </span>
            </span>
            <PlacementRequestStatusBadge status={request.status} />
            <span className="workspace-badge workspace-flag">
              {formatEnumLabel(request.priority)}
            </span>
          </summary>
          <h2 className="sr-only">
            Request details for {getUserName(request.studentProfile.user)} ·{" "}
            {request.title}
          </h2>
          <div>
            <p className="mb-3 text-sm text-muted-foreground">
              Created {formatDate(request.createdAt)}
            </p>
            <div className="rounded-lg border border-border bg-muted/30 p-4 lg:min-w-64">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <FileClock
                  aria-hidden="true"
                  className="h-4 w-4 text-primary"
                />
                {request.studentProfile.school || "School not provided"}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {request.studentProfile.gradeYear || "Grade not provided"} |{" "}
                {getLocation(request)}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Resume{" "}
                {request.studentProfile.resumes.length > 0
                  ? "uploaded"
                  : "not uploaded"}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <TagList
              empty="No specialties listed"
              label="Specialties"
              values={request.requestedSpecialties}
            />
            <TagList
              empty="No opportunity types listed"
              label="Opportunity types"
              values={request.requestedOpportunityTypes.map(formatEnumLabel)}
            />
            <TagList
              empty="No availability listed"
              label="Availability"
              values={request.availability}
            />
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <p className="text-sm font-medium text-foreground">
                Student context
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {request.description || "No student context provided."}
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                {request.remotePreference || "No remote preference"} |{" "}
                {request.urgency || "No urgency set"}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <p className="text-sm font-medium text-foreground">
                Internal notes
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {request.notes || "No internal notes yet."}
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                Assigned to{" "}
                {request.assignedStaff
                  ? getUserName(request.assignedStaff)
                  : "Unassigned"}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <form
              action={updatePlacementRequestStatus}
              className="rounded-lg border border-border bg-background p-4"
            >
              <input name="requestId" type="hidden" value={request.id} />
              <input name="redirectTo" type="hidden" value={redirectTo} />
              <label className="text-sm font-medium text-foreground">
                Status
                <select
                  className="workspace-field mt-2"
                  defaultValue={request.status}
                  name="status"
                >
                  {placementRequestStatusOptions.map((status) => (
                    <option key={status} value={status}>
                      {formatEnumLabel(status)}
                    </option>
                  ))}
                </select>
              </label>
              <SubmitAction
                className="workspace-action mt-3"
                label={`Update status for ${request.title}`}
                pendingLabel="Updating…"
                review={{
                  heading: "Update placement status?",
                  subject: requestSubject(request),
                  selection: "status",
                  explanation:
                    "This notifies the student and any assigned staff member. The system also attempts to email the student.",
                  confirm: "Update status",
                }}
              >
                Update status
              </SubmitAction>
            </form>

            <form
              action={assignPlacementRequest}
              className="rounded-lg border border-border bg-background p-4"
            >
              <input name="requestId" type="hidden" value={request.id} />
              <input name="redirectTo" type="hidden" value={redirectTo} />
              <label className="text-sm font-medium text-foreground">
                Assignee
                <select
                  className="workspace-field mt-2"
                  defaultValue={request.assignedStaffId ?? ""}
                  name="assignedStaffId"
                >
                  <option value="">Unassigned</option>
                  <PlacementStaffOptions staffUsers={staffUsers} />
                </select>
              </label>
              <SubmitAction
                className="workspace-action mt-3"
                label={`Assign ${request.title}`}
                pendingLabel="Assigning…"
                review={{
                  heading: "Update assignment?",
                  subject: requestSubject(request),
                  selection: "assignedStaffId",
                  selectionLabel: "Assignee",
                  explanation:
                    request.status === "NEW"
                      ? "Choosing a staff member sets this request to Assigned. The student and any new assignee receive a notification."
                      : "The student and any new assignee receive a notification.",
                  confirm: "Save assignment",
                }}
              >
                Assign
              </SubmitAction>
            </form>

            <form
              action={updatePlacementRequestPriority}
              className="rounded-lg border border-border bg-background p-4"
            >
              <input name="requestId" type="hidden" value={request.id} />
              <input name="redirectTo" type="hidden" value={redirectTo} />
              <label className="text-sm font-medium text-foreground">
                Priority
                <select
                  className="workspace-field mt-2"
                  defaultValue={request.priority}
                  name="priority"
                >
                  {placementRequestPriorityOptions.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </label>
              <button className="workspace-action mt-3" type="submit">
                Update priority
              </button>
            </form>

            <form
              action={updatePlacementRequestNotes}
              className="rounded-lg border border-border bg-background p-4"
            >
              <input name="requestId" type="hidden" value={request.id} />
              <input name="redirectTo" type="hidden" value={redirectTo} />
              <label className="text-sm font-medium text-foreground">
                Internal notes
                <textarea
                  className="workspace-field mt-2 min-h-24"
                  defaultValue={request.notes ?? ""}
                  name="notes"
                />
              </label>
              <button className="workspace-action mt-3" type="submit">
                Save notes
              </button>
            </form>
          </div>

          <RecordCommentThread
            entityId={request.id}
            entityType="PLACEMENT_REQUEST"
            redirectTo={redirectTo}
            thread={request.commentThread}
          />

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <FeedbackForm
              description="Rate how useful the current match context is for this request."
              entityId={request.id}
              entityType="PLACEMENT_REQUEST"
              existingFeedback={request.matchQualityFeedback}
              feedbackType="STAFF_MATCH_QUALITY"
              redirectTo={redirectTo}
              title="Match quality feedback"
            />
            <FeedbackForm
              description="Rate how difficult this placement request is to coordinate."
              entityId={request.id}
              entityType="PLACEMENT_REQUEST"
              existingFeedback={request.placementDifficultyFeedback}
              feedbackType="STAFF_PLACEMENT_DIFFICULTY"
              redirectTo={redirectTo}
              title="Placement difficulty feedback"
            />
          </div>
        </details>
      ))}
    </div>
  );
}
