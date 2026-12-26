import { PaginationControls } from "@/components/dashboard/pagination-controls";
import type {
  PanelSection,
  StudentPanelPages,
  StudentApplicationParams,
} from "@/lib/student/application-pages";
import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import type { ApplicationTaskProgress } from "@/lib/student/application-tasks";
import { ArrowRight, ClipboardCheck, FileText } from "lucide-react";
import Link from "next/link";

import { SubmitAction } from "@/components/dashboard/submit-action";
import { canSubmitExistingApplication } from "@/lib/student/application-workspace";
import { ApplicationIndex } from "./application-tracker";
import styles from "./application-tracker.module.css";
import { withdrawStudentApplication } from "@/app/dashboard/student/applications/actions";
import { RecordCommentThread } from "@/components/comments/record-comment-thread";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  FeedbackForm,
  type ExistingFeedback,
} from "@/components/feedback/feedback-form";
import { InterviewRequestPanel } from "@/components/interviews/interview-request-panel";
import {
  ApplicationOnboardingList,
  type ApplicationOnboardingItemView,
} from "@/components/onboarding/application-onboarding-list";
import { ServiceHourPanel } from "@/components/service-hours/service-hour-panel";
import { StudentApplicationStatusBadge } from "@/components/student/student-application-status-badge";
import type {
  ApplicationStatus,
  OpportunityVisibility,
} from "@/generated/prisma/enums";
import type { RecordCommentThread as RecordCommentThreadData } from "@/lib/comments/record-comments";
import type { InterviewRequestView } from "@/lib/interviews/interviews";
import type { ServiceHourRecordView } from "@/lib/service-hours/service-hours";

export type StudentApplicationListItem = {
  id: string;
  status: ApplicationStatus;
  progress: ApplicationTaskProgress;
  panels: StudentPanelPages;
  statement: string | null;
  submittedAt: Date | null;
  createdAt: Date;
  resume: {
    fileName: string;
  } | null;
  opportunity: {
    id: string;
    studentOrganizationName: string | null;
    deadline: Date | null;
    title: string;
    visibility: OpportunityVisibility;
    organization: {
      name: string;
    };
  };
  onboardingItems: ApplicationOnboardingItemView[];
  interviewRequests: InterviewRequestView[];
  serviceHourRecords: ServiceHourRecordView[];
  commentThread: RecordCommentThreadData;
  feedback: ExistingFeedback;
};

type StudentApplicationListProps = {
  applications: StudentApplicationListItem[];
  hasAnyApplications: boolean;
  filters: Record<string, string>;
  params: StudentApplicationParams;
};

const withdrawableStatuses = new Set<ApplicationStatus>([
  "SUBMITTED",
  "UNDER_REVIEW",
]);
function formatDate(value: Date | null) {
  if (!value) {
    return "Not recorded";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

const pathname = "/dashboard/student/applications";

function panelNavigation(
  application: StudentApplicationListItem,
  filters: Record<string, string>,
  section: PanelSection,
  interview?: string,
) {
  const base = application.panels[section];
  const current = interview ? application.panels.slots.get(interview) : base;
  if (!current || current.totalPages <= 1) return null;
  const searchParams = {
    ...filters,
    application: application.id,
    section,
    ...(interview ? { interview, sectionPage: String(base.page) } : {}),
  };
  return (
    <PaginationControls
      page={current.page}
      totalPages={current.totalPages}
      totalCount={current.totalCount}
      pageKey={interview ? "slotsPage" : "sectionPage"}
      pathname={pathname}
      anchor={
        interview ? "interview-" + interview : section + "-" + application.id
      }
      label={
        interview
          ? "Proposed time pages"
          : section === "hours"
            ? "Service hour pages"
            : section === "onboarding"
              ? "Onboarding pages"
              : "Interview pages"
      }
      searchParams={searchParams}
    />
  );
}

// Preserve only resolved UI parameters, never an arbitrary return URL.
export function applicationListReturnPath(
  records: StudentApplicationListItem[],
  filters: Record<string, string>,
  params: StudentApplicationParams,
) {
  const query = new URLSearchParams(filters);
  const current = records.find((app) => app.id === params.application);
  const section = params.section;
  if (
    current &&
    (section === "hours" ||
      section === "onboarding" ||
      section === "interviews")
  ) {
    query.set("application", current.id);
    query.set("section", section);
    query.set("sectionPage", String(current.panels[section].page));
    if (section === "interviews" && typeof params.interview === "string") {
      const slots = current.panels.slots.get(params.interview);
      if (slots) {
        query.set("interview", params.interview);
        query.set("slotsPage", String(slots.page));
      }
    }
  }
  return pathname + (query.size ? "?" + query.toString() : "");
}

export function StudentApplicationList({
  applications,
  hasAnyApplications,
  filters,
  params,
}: StudentApplicationListProps) {
  if (applications.length === 0) {
    return (
      <EmptyState
        action={
          !hasAnyApplications
            ? {
                label: "Browse opportunities",
                href: "/dashboard/student/opportunities",
              }
            : undefined
        }
        description={
          hasAnyApplications
            ? "Try changing the view or status filter to see more applications."
            : "Application workspaces will appear here after you start preparing or submit an application."
        }
        icon={ClipboardCheck}
        title={
          hasAnyApplications
            ? "No applications match these filters"
            : "No applications yet"
        }
      />
    );
  }

  const redirectTo = applicationListReturnPath(applications, filters, params);
  return (
    <div>
      <ApplicationIndex applications={applications} />
      {applications.map((application) => (
        <article
          className={styles.record}
          key={application.id}
          id={"application-" + application.id}
          tabIndex={-1}
        >
          <div className={styles.heading}>
            <div className="min-w-0">
              <div className={styles.summary}>
                <StudentApplicationStatusBadge status={application.status} />
                <span>
                  {application.submittedAt ? "Submitted " : "Started "}
                  {formatDate(application.submittedAt ?? application.createdAt)}
                </span>
              </div>
              <h2>{application.opportunity.title}</h2>
              <p>
                {application.opportunity.studentOrganizationName ??
                  application.opportunity.organization.name}
              </p>
              {application.opportunity.visibility === "STUDENT_PRIVATE" ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className="workspace-badge workspace-info">
                    Private
                  </span>
                  <span className="workspace-badge workspace-flag">
                    Not verified
                  </span>
                </div>
              ) : null}
            </div>
            <div className={styles.actions}>
              {canSubmitExistingApplication(application.status) && (
                <Link
                  prefetch={false}
                  className="workspace-action"
                  href={`/dashboard/student/applications/${application.id}`}
                >
                  Continue workspace <ArrowRight aria-hidden size={16} />
                </Link>
              )}
              <Link
                prefetch={false}
                className="workspace-link"
                href={`/dashboard/student/opportunities/${application.opportunity.id}`}
              >
                View opportunity
              </Link>
            </div>
          </div>

          {canSubmitExistingApplication(application.status) && (
            <section className={styles.progress}>
              <div>
                <strong>{application.progress.percent}% ready</strong>
                {application.opportunity.deadline && (
                  <span>
                    Deadline{" "}
                    {formatOfficialDeadline(application.opportunity.deadline)}
                  </span>
                )}
              </div>
              <progress
                aria-label={application.opportunity.title + " readiness"}
                className="workspace-progress mt-2"
                value={application.progress.percent}
                max="100"
              />
              {application.progress.requiredTotal > 0 && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {application.progress.completedRequired} of{" "}
                  {application.progress.requiredTotal} required tasks complete
                </p>
              )}
            </section>
          )}
          <details className="workspace-disclosure">
            <summary>Statement and resume</summary>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
              <div className="rounded-lg border border-border bg-muted/30 p-4">
                <p className="text-sm font-medium text-foreground">
                  Short statement
                </p>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                  {application.statement ||
                    (canSubmitExistingApplication(application.status)
                      ? "No statement added yet."
                      : "No statement recorded.")}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <FileText aria-hidden="true" className="h-4 w-4" />
                  Resume
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {application.resume?.fileName ?? "Resume no longer available"}
                </p>
              </div>
            </div>
          </details>
          {withdrawableStatuses.has(application.status) ? (
            <form
              action={withdrawStudentApplication}
              className={styles.withdraw}
            >
              <input
                name="applicationId"
                type="hidden"
                value={application.id}
              />
              <SubmitAction
                className="workspace-secondary border-error/40 text-error hover:bg-error/10"
                pendingLabel="Withdrawing…"
                review={{
                  heading: "Withdraw application?",
                  subject: application.opportunity.title,
                  explanation:
                    "This changes your application to Withdrawn and notifies the organization and Future Physicians administrators.",
                  confirm: "Confirm withdrawal",
                  destructive: true,
                }}
              >
                Withdraw application
              </SubmitAction>
            </form>
          ) : null}

          {application.status === "ACCEPTED" ? (
            <div className="mt-5 space-y-5">
              <div className="space-y-3" id={"onboarding-" + application.id}>
                <ApplicationOnboardingList
                  applicationId={application.id}
                  items={application.onboardingItems}
                  mode="student"
                  redirectTo={redirectTo}
                />
                {panelNavigation(application, filters, "onboarding")}
              </div>
              <div className="space-y-3" id={"hours-" + application.id}>
                <ServiceHourPanel
                  applicationId={application.id}
                  mode="student"
                  records={application.serviceHourRecords}
                  totalHours={application.panels.totalHours}
                  redirectTo={redirectTo}
                />
                {panelNavigation(application, filters, "hours")}
              </div>
            </div>
          ) : null}

          {application.interviewRequests.length > 0 && (
            <div className="mt-5 space-y-3" id={"interviews-" + application.id}>
              <InterviewRequestPanel
                applicationId={application.id}
                interviewRequests={application.interviewRequests}
                mode="student"
                totalRequests={application.panels.interviews.totalCount}
                slotNavigation={(requestId) =>
                  panelNavigation(application, filters, "interviews", requestId)
                }
                redirectTo={redirectTo}
              />
              {panelNavigation(application, filters, "interviews")}
            </div>
          )}
          <details className="workspace-disclosure">
            <summary>Comments and feedback</summary>
            <RecordCommentThread
              entityId={application.id}
              entityType="APPLICATION"
              redirectTo={redirectTo}
              thread={application.commentThread}
            />

            <div className="mt-5">
              <FeedbackForm
                description="Rate your application experience and share anything that would make the process clearer."
                entityId={application.id}
                entityType="APPLICATION"
                existingFeedback={application.feedback}
                feedbackType="STUDENT_APPLICATION_EXPERIENCE"
                redirectTo={redirectTo}
                title="Application feedback"
              />
            </div>
          </details>
        </article>
      ))}
    </div>
  );
}
