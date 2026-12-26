import {
  BriefcaseBusiness,
  FileText,
  GraduationCap,
  MapPin,
  UserRound,
} from "lucide-react";

import { updatePartnerApplicationStatus } from "@/app/dashboard/partner/applicants/actions";
import { RecordCommentThread } from "@/components/comments/record-comment-thread";
import { SubmitAction } from "@/components/dashboard/submit-action";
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
import { PartnerApplicantStatusBadge } from "@/components/partner/partner-applicant-status-badge";
import { PartnerResumeDownloadButton } from "@/components/partner/partner-resume-download-button";
import { ServiceHourPanel } from "@/components/service-hours/service-hour-panel";
import type {
  ApplicationStatus,
  OpportunityType,
} from "@/generated/prisma/enums";
import type { RecordCommentThread as RecordCommentThreadData } from "@/lib/comments/record-comments";
import type { InterviewRequestView } from "@/lib/interviews/interviews";
import { getApplicantFitExplanation } from "@/lib/matching/explanations";
import type { ServiceHourRecordView } from "@/lib/service-hours/service-hours";

export type PartnerApplicantListItem = {
  aiReview: {
    fitScore: number;
    gaps: string[];
    interviewQuestions: string[];
    matchReasons: string[];
    strengths: string[];
    summary: string;
  };
  applicantQualityFeedback: ExistingFeedback;
  reviewUsefulnessFeedback: ExistingFeedback;
  id: string;
  status: ApplicationStatus;
  statement: string | null;
  submittedAt: Date | null;
  createdAt: Date;
  reviewedAt: Date | null;
  interviewRequests: InterviewRequestView[];
  serviceHourRecords: ServiceHourRecordView[];
  onboardingItems: ApplicationOnboardingItemView[];
  commentThread: RecordCommentThreadData;
  resume: {
    fileName: string;
  } | null;
  opportunity: {
    id: string;
    title: string;
    type: OpportunityType;
    organization: {
      name: string;
    };
  };
  studentProfile: {
    school: string | null;
    gradeYear: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
    interestedSpecialties: string[];
    opportunityTypes: OpportunityType[];
    experienceLevel: string | null;
    user: {
      firstName: string | null;
      lastName: string | null;
      email: string;
    };
  };
};

type PartnerApplicantListProps = {
  applications: PartnerApplicantListItem[];
  hasAnyApplicants: boolean;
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

function getStudentName(application: PartnerApplicantListItem) {
  const { firstName, lastName, email } = application.studentProfile.user;
  const name = [firstName, lastName].filter(Boolean).join(" ");

  return name || email;
}

function getStudentLocation(application: PartnerApplicantListItem) {
  const { city, country, state } = application.studentProfile;
  const location = [city, state, country].filter(Boolean).join(", ");

  return location || "Location not provided";
}

function canUpdateStatus(status: ApplicationStatus) {
  return status !== "WITHDRAWN";
}

function DetailPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3">
      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

function ListDetail({
  icon: Icon,
  label,
  values,
}: {
  icon: typeof GraduationCap;
  label: string;
  values: readonly string[];
}) {
  return (
    <div>
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <Icon aria-hidden="true" className="h-4 w-4 text-primary" />
        {label}
      </div>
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
        <p className="mt-2 text-sm text-muted-foreground">Not provided</p>
      )}
    </div>
  );
}

export function PartnerApplicantList({
  applications,
  hasAnyApplicants,
  redirectTo,
}: PartnerApplicantListProps) {
  if (applications.length === 0) {
    return (
      <EmptyState
        description={
          hasAnyApplicants
            ? "Try changing the opportunity or status filter to see more applicants."
            : "Submitted student applications will appear here after students apply to your published opportunities."
        }
        icon={BriefcaseBusiness}
        title={
          hasAnyApplicants
            ? "No applicants match these filters"
            : "No applicants yet"
        }
      />
    );
  }

  return (
    <div className="workspace-review-list">
      {applications.map((application) => {
        const name = getStudentName(application);
        const statusUpdateAllowed = canUpdateStatus(application.status);
        const fitExplanation = getApplicantFitExplanation({
          gaps: application.aiReview.gaps,
          interviewQuestions: application.aiReview.interviewQuestions,
          matchReasons: application.aiReview.matchReasons,
          strengths: application.aiReview.strengths,
        });
        // Never present an unexplained number as a hiring recommendation.
        const hasReasons = [
          ...fitExplanation.fitReasons,
          ...fitExplanation.strengths,
          ...fitExplanation.possibleGaps,
        ].some((item) => item.trim());

        return (
          <details className="workspace-disclosure" key={application.id}>
            <summary>
              <span className="min-w-0 flex-1 basis-48">
                <strong>{name}</strong>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {application.studentProfile.user.email}
                </span>
              </span>
              <span className="min-w-0 flex-1 basis-52">
                <strong className="block text-sm">
                  {application.opportunity.title}
                </strong>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {application.opportunity.organization.name} ·{" "}
                  {formatEnumLabel(application.opportunity.type)}
                </span>
              </span>
              <span className="min-w-0 flex-1 basis-36">
                <PartnerApplicantStatusBadge status={application.status} />
                <span className="mt-1 block text-sm text-muted-foreground">
                  {application.submittedAt ? "Submitted " : "Created "}
                  {formatDate(application.submittedAt ?? application.createdAt)}
                </span>
              </span>
              <span
                aria-hidden
                className="text-sm font-bold text-primary underline underline-offset-4"
              >
                Review details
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
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <DetailPill
                label="School"
                value={application.studentProfile.school ?? "Not provided"}
              />
              <DetailPill
                label="Grade year"
                value={application.studentProfile.gradeYear ?? "Not provided"}
              />
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
              <div className="space-y-4 rounded-lg border border-border bg-muted/20 p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <MapPin aria-hidden="true" className="h-4 w-4 text-primary" />
                  {getStudentLocation(application)}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <ListDetail
                    icon={GraduationCap}
                    label="Specialties"
                    values={application.studentProfile.interestedSpecialties}
                  />
                  <ListDetail
                    icon={BriefcaseBusiness}
                    label="Opportunity types"
                    values={application.studentProfile.opportunityTypes}
                  />
                </div>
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
                <div className="mt-4">
                  <PartnerResumeDownloadButton
                    applicationId={application.id}
                    disabled={!application.resume}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-border bg-muted/20 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <UserRound
                  aria-hidden="true"
                  className="h-4 w-4 text-primary"
                />
                Application statement
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {application.statement || "No statement submitted."}
              </p>
            </div>

            <div className="mt-5 rounded-lg border border-border bg-background p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Applicant review assist
                  </p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {fitExplanation.disclaimer}
                  </p>
                </div>
                {hasReasons && (
                  <span className="shrink-0 rounded-md border border-border px-2 py-1 text-sm font-semibold text-foreground">
                    Match score {application.aiReview.fitScore}/100
                  </span>
                )}
              </div>
              {hasReasons ? (
                application.aiReview.summary && (
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">
                    {application.aiReview.summary}
                  </p>
                )
              ) : (
                <p className="mt-3 text-sm leading-6">
                  No match explanation is available. Compare the application and
                  résumé with the program requirements before updating the
                  status.
                </p>
              )}
              {(hasReasons || fitExplanation.suggestedQuestions.length > 0) && (
                <div className="mt-4 grid gap-4 lg:grid-cols-3">
                  <ReviewList
                    items={fitExplanation.strengths}
                    title="Strengths"
                  />
                  <ReviewList
                    items={[
                      ...fitExplanation.fitReasons,
                      ...fitExplanation.possibleGaps,
                    ]}
                    title="Explanation and gaps"
                  />
                  <ReviewList
                    items={fitExplanation.suggestedQuestions}
                    title="Suggested questions"
                  />
                </div>
              )}
            </div>

            <form
              action={updatePartnerApplicationStatus}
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
              <label className="text-sm font-medium text-foreground sm:w-56">
                Review status
                <select
                  className="workspace-field mt-2"
                  defaultValue=""
                  disabled={!statusUpdateAllowed}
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
                disabled={!statusUpdateAllowed}
                pendingLabel="Updating…"
                review={{
                  heading: "Update application status?",
                  subject: name + " · " + application.opportunity.title,
                  selection: "status",
                  explanation:
                    "This changes the application record that the student sees.",
                  confirm: "Update status",
                }}
              >
                Update status
              </SubmitAction>
              {!statusUpdateAllowed ? (
                <p className="text-sm text-muted-foreground">
                  Withdrawn applications cannot be changed by partners.
                </p>
              ) : null}
            </form>

            {application.status === "ACCEPTED" ? (
              <div className="mt-5 space-y-5">
                <ApplicationOnboardingList
                  applicationId={application.id}
                  items={application.onboardingItems}
                  mode="reviewer"
                  redirectTo={redirectTo}
                />
                <ServiceHourPanel
                  applicationId={application.id}
                  mode="partner"
                  records={application.serviceHourRecords}
                  subject={`${name} · ${application.opportunity.title}`}
                  redirectTo={redirectTo}
                />
              </div>
            ) : null}

            <div className="mt-5">
              <InterviewRequestPanel
                applicationId={application.id}
                interviewRequests={application.interviewRequests}
                mode="partner"
                subject={`${name} · ${application.opportunity.title}`}
                redirectTo={redirectTo}
              />
            </div>

            <RecordCommentThread
              entityId={application.id}
              entityType="APPLICATION"
              redirectTo={redirectTo}
              thread={application.commentThread}
            />

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              <FeedbackForm
                description="Rate how well this applicant fits the opportunity context."
                entityId={application.id}
                entityType="APPLICATION"
                existingFeedback={application.applicantQualityFeedback}
                feedbackType="PARTNER_APPLICANT_QUALITY"
                redirectTo={redirectTo}
                title="Applicant quality feedback"
              />
              <FeedbackForm
                description="Rate whether the review assist content helped your evaluation."
                entityId={application.id}
                entityType="APPLICATION"
                existingFeedback={application.reviewUsefulnessFeedback}
                feedbackType="PARTNER_REVIEW_USEFULNESS"
                redirectTo={redirectTo}
                title="Review usefulness feedback"
              />
            </div>
          </details>
        );
      })}
    </div>
  );
}

function ReviewList({ items, title }: { items: string[]; title: string }) {
  if (!items.length) return null;
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <ul className="mt-2 space-y-2 text-sm leading-6 text-muted-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
