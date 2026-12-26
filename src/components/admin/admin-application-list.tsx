import { FileText, Search } from "lucide-react";

import { updateAdminApplicationStatus } from "@/app/dashboard/admin/applications/actions";
import { ApplicationStatusBadge } from "@/components/admin/application-status-badge";
import { RecordCommentThread } from "@/components/comments/record-comment-thread";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  ApplicationOnboardingList,
  type ApplicationOnboardingItemView,
} from "@/components/onboarding/application-onboarding-list";
import { InterviewRequestPanel } from "@/components/interviews/interview-request-panel";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import type { RecordCommentThread as RecordCommentThreadData } from "@/lib/comments/record-comments";
import type { InterviewRequestView } from "@/lib/interviews/interviews";

export type AdminApplicationListItem = {
  id: string;
  status: ApplicationStatus;
  statement: string | null;
  submittedAt: Date | null;
  createdAt: Date;
  reviewedAt: Date | null;
  onboardingItems: ApplicationOnboardingItemView[];
  interviewRequests: InterviewRequestView[];
  commentThread: RecordCommentThreadData;
  resume: {
    fileName: string;
  } | null;
  opportunity: {
    id: string;
    title: string;
    organization: {
      id: string;
      name: string;
    };
  };
  studentProfile: {
    user: {
      firstName: string | null;
      lastName: string | null;
      email: string;
    };
  };
};

type AdminApplicationListProps = {
  applications: AdminApplicationListItem[];
  redirectTo: string;
};

const updateStatuses: ApplicationStatus[] = [
  "UNDER_REVIEW",
  "INTERVIEW",
  "ACCEPTED",
  "REJECTED",
];

function formatDate(value: Date | null) {
  if (!value) {
    return "Not recorded";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getStudentName(application: AdminApplicationListItem) {
  const { firstName, lastName, email } = application.studentProfile.user;
  const name = [firstName, lastName].filter(Boolean).join(" ");

  return name || email;
}

export function AdminApplicationList({
  applications,
  redirectTo,
}: AdminApplicationListProps) {
  if (applications.length === 0) {
    return (
      <EmptyState
        description="No applications match the current filters. Clear the filters to return to the full application list."
        icon={Search}
        title="No applications found"
      />
    );
  }

  return (
    <div className="workspace-review-list workspace-applications">
      <div className="workspace-application-head" aria-hidden="true">
        <span>Student</span>
        <span>Opportunity & partner</span>
        <span>Status & date</span>
      </div>
      {applications.map((application) => {
        const canUpdate = application.status !== "WITHDRAWN";

        return (
          <details className="workspace-disclosure" key={application.id}>
            <summary>
              <span className="min-w-0 flex-1 basis-48">
                <span className="workspace-application-label">Student</span>
                <strong className="block">{getStudentName(application)}</strong>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {application.studentProfile.user.email}
                </span>
              </span>
              <span className="min-w-0 flex-1 basis-52">
                <span className="workspace-application-label">
                  Opportunity & partner
                </span>
                <strong className="block text-sm">
                  {application.opportunity.title}
                </strong>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {application.opportunity.organization.name}
                </span>
              </span>
              <span className="min-w-0 flex-1 basis-36">
                <span className="workspace-application-label">
                  Status & date
                </span>
                <ApplicationStatusBadge status={application.status} />
                <span className="mt-1 block text-sm text-muted-foreground">
                  {application.submittedAt ? "Submitted " : "Created "}
                  {formatDate(application.submittedAt ?? application.createdAt)}
                </span>
              </span>
            </summary>
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <h2 className="workspace-title">Application materials</h2>
              <a
                href={`#review-status-${application.id}`}
                className="workspace-link"
              >
                Jump to status
              </a>
            </div>
            <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
              <div className="rounded-lg border border-border bg-muted/20 p-4">
                <p className="text-sm font-medium text-foreground">Statement</p>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                  {application.statement || "No statement submitted."}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/20 p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <FileText
                    aria-hidden="true"
                    className="h-4 w-4 text-primary"
                  />
                  Resume
                </div>
                <p className="mt-2 break-words text-sm text-muted-foreground">
                  {application.resume?.fileName ?? "Resume no longer available"}
                </p>
                <p className="mt-3 text-xs text-muted-foreground">
                  {application.reviewedAt
                    ? `Reviewed ${formatDate(application.reviewedAt)}`
                    : "No review recorded"}
                </p>
              </div>
            </div>

            <form
              action={updateAdminApplicationStatus}
              className="mt-5 flex flex-wrap items-end gap-3 rounded-xl bg-[var(--fp-sage)] p-4"
              id={`review-status-${application.id}`}
              tabIndex={-1}
            >
              <input
                name="applicationId"
                type="hidden"
                value={application.id}
              />
              <input name="redirectTo" type="hidden" value={redirectTo} />
              <p className="w-full min-w-0 text-sm">
                <strong>{getStudentName(application)}</strong> ·{" "}
                {application.opportunity.title}
              </p>
              <label className="min-w-0 text-sm font-medium text-foreground sm:w-56">
                Admin status
                <select
                  className="workspace-field mt-2"
                  defaultValue=""
                  disabled={!canUpdate}
                  name="status"
                  required
                >
                  <option value="">Choose status</option>
                  {updateStatuses.map((status) => (
                    <option key={status} value={status}>
                      {formatEnumLabel(status)}
                    </option>
                  ))}
                </select>
              </label>
              <SubmitAction
                disabled={!canUpdate}
                pendingLabel="Updating…"
                review={{
                  heading: "Update application status?",
                  subject:
                    getStudentName(application) +
                    " · " +
                    application.opportunity.title,
                  selection: "status",
                  explanation:
                    "This changes the application record that the student sees.",
                  confirm: "Update status",
                }}
              >
                Update status
              </SubmitAction>
              {!canUpdate ? (
                <p className="text-sm text-muted-foreground">
                  Withdrawn applications cannot be changed by admins.
                </p>
              ) : null}
            </form>

            <div className="mt-5">
              <InterviewRequestPanel
                applicationId={application.id}
                interviewRequests={application.interviewRequests}
                mode="readonly"
                redirectTo={redirectTo}
              />
            </div>

            {application.status === "ACCEPTED" ? (
              <ApplicationOnboardingList
                applicationId={application.id}
                items={application.onboardingItems}
                mode="reviewer"
                redirectTo={redirectTo}
              />
            ) : null}

            <RecordCommentThread
              entityId={application.id}
              entityType="APPLICATION"
              redirectTo={redirectTo}
              thread={application.commentThread}
            />
          </details>
        );
      })}
    </div>
  );
}
