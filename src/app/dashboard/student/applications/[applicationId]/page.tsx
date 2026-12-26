import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { ApplicationWorkspaceOverview } from "@/components/student/application-workspace-overview";
import styles from "@/components/student/application-workspace.module.css";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { OpportunityRelationshipDisclaimer } from "@/components/opportunities/opportunity-relationship-badge";
import {
  applicationDateLabel,
  getOpportunityOpening,
} from "@/components/opportunities/opportunity-presentation";
import {
  StudentApplicationTaskList,
  type StudentApplicationTaskListItem,
} from "@/components/student/student-application-task-list";
import { prisma } from "@/lib/db/prisma";
import {
  isStudentOpportunityPreparable,
  isStudentOpportunitySubmittable,
} from "@/lib/opportunities/student-visibility";
import { loadOptionalWorkflowData } from "@/lib/reliability/workflow-errors";
import { isSafeExternalUrl } from "@/lib/security/safe-url";
import {
  getApplicationNextAction,
  getApplicationTaskProgress,
  groupApplicationTasks,
} from "@/lib/student/application-tasks";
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
  searchParams: Promise<{ reference?: string; workspace?: string }>;
}) {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const { applicationId } = await params;
  const profile = getCompletedStudentProfile(user.studentProfile);
  if (!profile) notFound();

  const application = await prisma.application.findFirst({
    where: { id: applicationId, studentProfileId: profile.id },
    include: {
      tasks: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
      resume: { select: { fileName: true } },
      opportunity: {
        include: { organization: { select: { name: true } } },
      },
    },
  });
  if (!application) notFound();
  const [resumeResult, notificationPreferenceResult] = await Promise.all([
    loadOptionalWorkflowData({
      action: "load_application_resumes",
      fallback: [],
      load: () =>
        prisma.resume.findMany({
          where: { studentProfileId: profile.id },
          orderBy: { updatedAt: "desc" },
          select: { fileName: true, id: true },
        }),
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
  const progress = getApplicationTaskProgress(
    application.tasks,
    application.completionPercent,
  );
  const nextAction = getApplicationNextAction(
    application.tasks,
    {
      applicationId: application.id,
      canSubmit: submissionAllowed,
      opportunityId: application.opportunityId,
    },
    now,
    notificationPreference.timezone,
  );
  const taskItems: StudentApplicationTaskListItem[] = application.tasks.map(
    (task) => ({
      ...task,
      applicationStatus: application.status,
      opportunityId: application.opportunityId,
      opportunityTitle: application.opportunity.title,
      organizationName,
    }),
  );
  const taskGroups = groupApplicationTasks(
    taskItems,
    now,
    notificationPreference.timezone,
  );
  const hasStructuredPlan = application.tasks.some((task) => task.taskKey);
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
      >
        {officialApplicationAction && (
          <a
            className="workspace-secondary"
            href={officialApplicationAction.href}
            rel="noopener noreferrer"
            target="_blank"
          >
            <ExternalLink aria-hidden="true" size={16} />
            {officialApplicationAction.label}
            <span className="sr-only">
              {" "}
              for {organizationName} (opens in a new tab)
            </span>
          </a>
        )}
      </DashboardHeading>
      <div className={styles.context}>
        {isPrivateStudentOpportunity && (
          <p className="workspace-badge workspace-info mb-2">
            Student-added external application · Private · Not verified by FP
          </p>
        )}
        <OpportunityRelationshipDisclaimer
          relationshipType={application.opportunity.relationshipType}
        />
      </div>
      <ApplicationWorkspaceOverview
        availability={applicationDateLabel(
          application.opportunity.opensAt,
          opening,
          opportunitySubmissionAllowed,
        )}
        officialDeadline={application.opportunity.deadline}
        targetDeadline={application.targetDeadline}
        progress={progress}
        nextAction={nextAction}
      />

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
        <section className={styles.submission}>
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
            <SubmitAction pendingLabel="Creating tasks…">
              Create preparation tasks
            </SubmitAction>
          </form>
        </section>
      ) : null}

      <form
        action={updateApplicationWorkspace}
        className={styles.editor}
        id="workspace-plan"
      >
        <input name="applicationId" type="hidden" value={application.id} />
        <input
          name="expectedUpdatedAt"
          type="hidden"
          value={application.updatedAt.toISOString()}
        />
        <div>
          <div>
            <h2>Your plan</h2>
            <p>
              Your target date and notes stay private. Completing required tasks
              updates your progress and next action.
            </p>
            {workspaceStatus && (
              <WorkspaceSaveStatus
                reference={safeReference}
                status={workspaceStatus}
              />
            )}
          </div>
          <div>
            <div className="grid gap-4 md:grid-cols-2">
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
              <label className="block text-sm font-medium">
                Resume for this application
                <select
                  className="workspace-field mt-2"
                  defaultValue={application.resumeId ?? ""}
                  name="resumeId"
                >
                  <option value="">No resume selected</option>
                  {resumes.map((resume) => (
                    <option key={resume.id} value={resume.id}>
                      {resume.fileName}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="mt-4 block text-sm font-medium">
              Private notes
              <textarea
                className="workspace-field mt-2"
                defaultValue={application.privateNotes ?? ""}
                maxLength={10000}
                name="privateNotes"
                rows={4}
              />
            </label>
            <SubmitAction
              pendingLabel="Saving workspace…"
              className="workspace-action mt-4"
            >
              Save workspace
            </SubmitAction>
          </div>
        </div>
      </form>

      <section className="pt-3">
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
            inWorkspace
            groups={taskGroups}
            now={now}
            timezone={notificationPreference.timezone}
          />
        </div>
      </section>

      <section className={styles.submission}>
        {submissionAllowed ? (
          <>
            <h2>Submission is always your action</h2>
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
                  className="workspace-secondary"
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
                className="workspace-action"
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
            <h2>Continue preparation</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {submissionUnavailableMessage} Submission and confirmation
              controls will appear only when the opportunity is open.
            </p>
            {officialSourceUrl ? (
              <a
                className="workspace-secondary mt-4"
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
            <h2>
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
                className="workspace-secondary mt-4"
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
  const message = Object.hasOwn(messages, status) ? messages[status] : null;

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
