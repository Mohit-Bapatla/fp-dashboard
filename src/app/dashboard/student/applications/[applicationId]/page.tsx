import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { WorkspaceTaskAnchor } from "@/components/student/workspace-task-anchor";
import { getPageParam } from "@/lib/pagination";
import { workspaceOpportunityAccess } from "@/lib/student/owned-records";
import { readTaskSummaries } from "@/lib/student/task-summary";
import { readStudentTaskPage } from "@/lib/student/task-page";
import { WorkspaceSelect } from "@/components/student/workspace-select";
import {
  emptyWorkspaceOptions,
  readWorkspaceOptions,
  workspaceViewer,
} from "@/lib/student/workspace-options";
import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { OpportunityRelationshipDisclaimer } from "@/components/opportunities/opportunity-relationship-badge";
import {
  applicationDateLabel,
  getOpportunityOpening,
} from "@/components/opportunities/opportunity-presentation";
import { StudentApplicationTaskList } from "@/components/student/student-application-task-list";
import { prisma } from "@/lib/db/prisma";
import {
  isStudentOpportunityPreparable,
  isStudentOpportunitySubmittable,
} from "@/lib/opportunities/student-visibility";
import { loadOptionalWorkflowData } from "@/lib/reliability/workflow-errors";
import { isSafeExternalUrl } from "@/lib/security/safe-url";
import {
  canSubmitExistingApplication,
  getOfficialApplicationAction,
} from "@/lib/student/application-workspace";
import { assertStudentAccess } from "@/lib/student/authorization";
import {
  getStudentNotificationPreference,
  resolveStudentNotificationPreference,
} from "@/lib/student/notification-preferences";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

import {
  startApplicationWorkspace,
  updateApplicationWorkspace,
} from "../workspace-actions";

function formatDate(value: Date | null) {
  return value
    ? new Intl.DateTimeFormat("en", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(value)
    : "Not specified";
}

function formatStatus(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default async function ApplicationWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ applicationId: string }>;
  searchParams: Promise<{
    reference?: string;
    workspace?: string;
    tasksPage?: string;
    task?: string;
  }>;
}) {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const { applicationId } = await params;
  const profile = getCompletedStudentProfile(user.studentProfile);
  if (!profile) notFound();

  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      studentProfileId: profile.id,
      opportunity: workspaceOpportunityAccess(profile.id),
    },
    select: {
      id: true,
      applicationMethod: true,
      completionPercent: true,
      opportunityId: true,
      privateNotes: true,
      resumeId: true,
      status: true,
      targetDeadline: true,
      updatedAt: true,
      opportunity: {
        select: {
          applicationMethod: true,
          availabilityStatus: true,
          deadline: true,
          endsAt: true,
          officialApplicationUrl: true,
          officialSourceUrl: true,
          opensAt: true,
          organization: { select: { name: true } },
          relationshipType: true,
          sourceType: true,
          status: true,
          studentOrganizationName: true,
          studentOwnerProfileId: true,
          title: true,
          verificationStatus: true,
          visibility: true,
        },
      },
    },
  });
  if (!application) notFound();
  const [resumeResult, notificationPreferenceResult] = await Promise.all([
    loadOptionalWorkflowData({
      action: "load_application_resumes",
      fallback: emptyWorkspaceOptions,
      load: () =>
        readWorkspaceOptions(
          profile.id,
          { kind: "resume", page: 1, search: "" },
          application.resumeId,
        ),
      route: "/dashboard/student/applications/[applicationId]",
      userId: user.id,
    }),
    loadOptionalWorkflowData({
      action: "load_application_notification_preference",
      fallback: resolveStudentNotificationPreference(null),
      load: () => getStudentNotificationPreference(profile.id),
      route: "/dashboard/student/applications/[applicationId]",
      userId: user.id,
    }),
  ]);
  const resumes = resumeResult.value;
  const notificationPreference = notificationPreferenceResult.value;
  const optionalDataAvailable =
    resumeResult.available && notificationPreferenceResult.available;
  const workspaceParams = await searchParams;
  const workspaceStatus = workspaceParams.workspace;
  const reference = workspaceParams.reference;
  const safeReference =
    reference && /^[A-F0-9]{8}$/.test(reference) ? reference : null;

  const now = new Date();
  const opportunitySubmissionAllowed = isStudentOpportunitySubmittable(
    application.opportunity,
    profile.id,
    now,
  );
  const isPreSubmissionApplication = canSubmitExistingApplication(
    application.status,
  );
  const submissionAllowed =
    opportunitySubmissionAllowed && isPreSubmissionApplication;
  const organizationName =
    application.opportunity.studentOrganizationName ??
    application.opportunity.organization.name;
  const isPrivateStudentOpportunity =
    application.opportunity.visibility === "STUDENT_PRIVATE";
  const officialApplicationUrl = isSafeExternalUrl(
    application.opportunity.officialApplicationUrl,
  )
    ? application.opportunity.officialApplicationUrl
    : null;
  const officialApplicationAction = getOfficialApplicationAction({
    applicationMethod: application.applicationMethod,
    officialApplicationUrl,
  });
  const officialSourceUrl = isSafeExternalUrl(
    application.opportunity.officialSourceUrl,
  )
    ? application.opportunity.officialSourceUrl
    : null;
  const externalSubmissionUrl = isPrivateStudentOpportunity
    ? officialSourceUrl
    : officialApplicationUrl;
  const sourceLinkLabel = isPrivateStudentOpportunity
    ? "Open student-provided link"
    : "View official source";
  const path =
    "/dashboard/student/applications/" + encodeURIComponent(application.id);
  const timezone = notificationPreference.timezone;
  const target =
    typeof workspaceParams.task === "string" &&
    workspaceParams.task.length <= 256
      ? workspaceParams.task
      : undefined;
  const [summaries, tasks] = await Promise.all([
    readTaskSummaries({
      studentProfileId: profile.id,
      applications: [
        {
          id: application.id,
          opportunityId: application.opportunityId,
          completionPercent: application.completionPercent,
          canSubmit: submissionAllowed,
        },
      ],
      now,
      timezone,
    }),
    readStudentTaskPage({
      studentProfileId: profile.id,
      workspace: { applicationId: application.id, target },
      page: getPageParam(workspaceParams.tasksPage),
      now,
      timezone,
    }),
  ]);
  const summary = summaries.get(application.id);
  if (!summary) notFound();
  const { progress, nextAction, hasStructuredPlan } = summary;
  const opening = isStudentOpportunityPreparable(
    application.opportunity,
    profile.id,
    now,
  )
    ? getOpportunityOpening(application.opportunity, now)
    : null;
  const submissionUnavailableMessage =
    opening?.message ??
    (application.opportunity.deadline && application.opportunity.deadline < now
      ? "The application deadline has passed."
      : "Submission is not currently available for this opportunity.");

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Application workspace"
        title={application.opportunity.title}
        description={
          <>
            {organizationName} {" · "} {formatStatus(application.status)}
          </>
        }
      />
      {isPrivateStudentOpportunity ? (
        <p className="mt-3 inline-flex workspace-badge workspace-info">
          Student-added external application · Private · Not verified by FP
        </p>
      ) : null}
      <div className="mt-4 rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
        <OpportunityRelationshipDisclaimer
          relationshipType={application.opportunity.relationshipType}
        />
      </div>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Official deadline:{" "}
          <span className="font-semibold text-foreground">
            {application.opportunity.deadline
              ? formatOfficialDeadline(application.opportunity.deadline)
              : "Not specified"}
          </span>
        </p>
        {officialApplicationAction ? (
          <a
            className="workspace-action w-full sm:w-auto"
            href={officialApplicationAction.href}
            rel="noopener noreferrer"
            target="_blank"
          >
            <ExternalLink aria-hidden="true" className="h-4 w-4" />
            {officialApplicationAction.label}
            <span className="sr-only"> for {organizationName}</span>
          </a>
        ) : null}
      </div>

      {!optionalDataAvailable ? (
        <section
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
          role="status"
        >
          Your application is available, but some optional preferences or resume
          choices could not be loaded. You can keep working and try this page
          again later.
        </section>
      ) : null}

      {!hasStructuredPlan ? (
        <section className="rounded-xl border border-primary/20 bg-primary/[0.04] p-6">
          <h2 className="workspace-title">Build your application plan</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            This external application is saved, but its required preparation
            tasks have not been created yet.
          </p>
          <form action={startApplicationWorkspace} className="mt-4">
            <input
              name="opportunityId"
              type="hidden"
              value={application.opportunityId}
            />
            <button className="workspace-action" type="submit">
              Create preparation tasks
            </button>
          </form>
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <WorkspaceFact
          label="Applications"
          value={applicationDateLabel(
            application.opportunity.opensAt,
            opening,
            opportunitySubmissionAllowed,
          )}
        />
        <WorkspaceFact
          label="Official deadline"
          value={
            application.opportunity.deadline
              ? formatOfficialDeadline(application.opportunity.deadline)
              : "Not specified"
          }
        />
        <WorkspaceFact
          label="Personal target"
          value={formatDate(application.targetDeadline)}
        />
        <div className="rounded-xl border border-border p-5">
          <p className="text-sm text-muted-foreground">Progress</p>
          <p className="mt-1 font-semibold">{progress.percent}%</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {progress.requiredTotal > 0
              ? `${progress.completedRequired} of ${progress.requiredTotal} required tasks`
              : "Calculated as tasks are added"}
          </p>
        </div>
      </section>

      {nextAction ? (
        <section className="rounded-xl border border-primary/20 bg-primary/[0.04] p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
            Next best action
          </p>
          <h2 className="mt-2 workspace-title">{nextAction.task.title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {nextAction.whyItMatters}
          </p>
          <Link className="workspace-action mt-4" href={nextAction.href}>
            Open next action
          </Link>
        </section>
      ) : null}

      <form
        action={updateApplicationWorkspace}
        className="workspace-panel"
        id="workspace-plan"
      >
        <input name="applicationId" type="hidden" value={application.id} />
        <input
          name="expectedUpdatedAt"
          type="hidden"
          value={application.updatedAt.toISOString()}
        />
        <h2 className="workspace-title">Your plan</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Progress and next actions are calculated from required tasks. Your
          notes and target date stay private.
        </p>
        {workspaceStatus ? (
          <WorkspaceSaveStatus
            reference={safeReference}
            status={workspaceStatus}
          />
        ) : null}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block text-sm font-medium">
            Personal target date
            <input
              className="workspace-field mt-2"
              defaultValue={
                application.targetDeadline?.toISOString().slice(0, 10) ?? ""
              }
              name="targetDeadline"
              type="date"
            />
          </label>
          {resumeResult.available ? (
            <WorkspaceSelect
              key={
                workspaceViewer(userId, profile.id) +
                application.id +
                (application.resumeId ?? "")
              }
              initial={resumes}
              viewer={workspaceViewer(userId, profile.id)}
              name="resumeId"
              label="Resume for this application"
              placeholder="No resume selected"
            />
          ) : (
            <input
              type="hidden"
              name="resumeId"
              value={application.resumeId ?? ""}
            />
          )}
        </div>
        <label className="mt-4 block text-sm font-medium">
          Private notes
          <textarea
            className="mt-2 w-full rounded-lg border border-border bg-background p-3"
            defaultValue={application.privateNotes ?? ""}
            maxLength={10000}
            name="privateNotes"
            rows={5}
          />
        </label>
        <button className="workspace-action mt-4" type="submit">
          Save workspace
        </button>
      </form>

      <section className="workspace-panel" id="application-tasks">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="workspace-title">Application tasks</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Update statuses here or manage every application from the Tasks
              page.
            </p>
          </div>
          <Link
            prefetch={false}
            className="workspace-secondary"
            href={`/dashboard/student/tasks?applicationId=${application.id}`}
          >
            Open task manager
          </Link>
        </div>
        <div className="mt-6">
          <StudentApplicationTaskList
            groups={tasks.groups}
            paginated={tasks.totalPages > 1}
            now={now}
            timezone={notificationPreference.timezone}
          />
          {tasks.totalPages > 1 && (
            <>
              <WorkspaceTaskAnchor
                path={path}
                page={tasks.page}
                target={target}
              />
              <PaginationControls
                page={tasks.page}
                totalPages={tasks.totalPages}
                totalCount={tasks.totalCount}
                pageKey="tasksPage"
                anchor="application-tasks"
                pathname={path}
                label="Application task pages"
                searchParams={{}}
              />
            </>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-muted/30 p-6">
        {submissionAllowed ? (
          <>
            <h2 className="font-semibold">Submission is always your action</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {application.applicationMethod === "EXTERNAL_PORTAL"
                ? isPrivateStudentOpportunity
                  ? "Future Physicians does not verify or submit this private external application. Use the link you added, then explicitly confirm your submission here."
                  : "Future Physicians does not submit this external application. Submit in the host portal, then explicitly confirm it here."
                : "Review your materials, then submit through Future Physicians when you’re ready."}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {application.applicationMethod === "EXTERNAL_PORTAL" &&
              externalSubmissionUrl ? (
                <a
                  className="rounded-lg border border-border px-4 py-2 text-sm font-medium"
                  href={externalSubmissionUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  {isPrivateStudentOpportunity
                    ? "Open student-provided link"
                    : "Open official application"}
                </a>
              ) : null}
              <Link
                prefetch={false}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
                href={`/dashboard/student/opportunities/${application.opportunityId}/apply`}
              >
                {application.applicationMethod === "EXTERNAL_PORTAL"
                  ? isPrivateStudentOpportunity
                    ? "Confirm external submission"
                    : "Confirm host submission"
                  : "Continue submission"}
              </Link>
            </div>
          </>
        ) : isPreSubmissionApplication ? (
          <>
            <h2 className="font-semibold">Continue preparation</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {submissionUnavailableMessage} Submission and confirmation
              controls will appear only when the opportunity is open.
            </p>
            {officialSourceUrl ? (
              <a
                className="mt-4 inline-flex rounded-lg border border-border px-4 py-2 text-sm font-medium"
                href={officialSourceUrl}
                rel="noreferrer"
                target="_blank"
              >
                {sourceLinkLabel}
              </a>
            ) : null}
          </>
        ) : (
          <>
            <h2 className="font-semibold">
              Application {formatStatus(application.status).toLowerCase()}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Submission and confirmation controls are available only while an
              application is still in a pre-submission workspace. You can review
              this workspace, but you cannot submit the application again from
              here.
            </p>
            {officialSourceUrl ? (
              <a
                className="mt-4 inline-flex rounded-lg border border-border px-4 py-2 text-sm font-medium"
                href={officialSourceUrl}
                rel="noreferrer"
                target="_blank"
              >
                {sourceLinkLabel}
              </a>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}

function WorkspaceSaveStatus({
  reference,
  status,
}: {
  reference: string | null;
  status: string;
}) {
  const messages: Record<string, string> = {
    conflict:
      "This workspace changed in another tab. Reload the page, review the latest values, and try again.",
    error: `We could not save your workspace. Your earlier data is still available. Try again.${reference ? ` If the problem continues, contact support with reference ${reference}.` : ""}`,
    invalid_date: "Choose a valid target date and try again.",
    rate_limited:
      "Too many updates were attempted. Wait a moment and try again.",
    saved: "Workspace saved.",
  };
  const message = messages[status];

  if (!message) {
    return null;
  }

  const isSuccess = status === "saved";

  return (
    <p
      className={`mt-4 rounded-lg border p-3 text-sm ${
        isSuccess ? "workspace-positive" : "workspace-flag"
      }`}
      role={isSuccess ? "status" : "alert"}
    >
      {message}
    </p>
  );
}

function WorkspaceFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-semibold">{value}</p>
    </div>
  );
}
