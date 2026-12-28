import { WorkspacePlanForm } from "@/components/student/workspace-plan-form";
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
  saveApplicationPlan,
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
  const viewer = workspaceViewer(userId, profile.id);
  const notificationPreference = notificationPreferenceResult.value;
  const resumesAvailable = resumeResult.available;
  const preferencesAvailable = notificationPreferenceResult.available;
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
        studentEntered={isPrivateStudentOpportunity}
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

      <WorkspacePlanForm
        key={application.id + application.updatedAt.toISOString()}
        saveAction={saveApplicationPlan}
        editable={isPreSubmissionApplication}
        initialStatus={workspaceStatus}
        reference={safeReference}
      >
        <input name="applicationId" type="hidden" value={application.id} />
        <input
          name="expectedUpdatedAt"
          type="hidden"
          value={application.updatedAt.toISOString()}
        />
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
          {resumesAvailable ? (
            <WorkspaceSelect
              key={viewer + application.id + (application.resumeId ?? "")}
              initial={resumes}
              viewer={viewer}
              name="resumeId"
              label="Resume for this application"
              placeholder="No resume selected"
            />
          ) : (
            <div className="text-sm">
              <p className="font-medium">Resume for this application</p>
              <input
                type="hidden"
                name="resumeId"
                value={application.resumeId ?? ""}
              />
              <p className="mt-2" role="status">
                Resume choices could not be loaded.{" "}
                {application.resumeId
                  ? "Saving will keep your attached resume."
                  : "No resume is attached."}
              </p>
            </div>
          )}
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
      </WorkspacePlanForm>
      {!preferencesAvailable && (
        <p className="text-sm text-muted-foreground" role="status">
          Reminder preferences are temporarily unavailable. You can still work
          on your application.
        </p>
      )}

      <section className="pt-3" id="application-tasks">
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
