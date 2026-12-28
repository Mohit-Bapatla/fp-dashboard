import { SubmitAction } from "@/components/dashboard/submit-action";
import {
  emptyWorkspaceOptions,
  readWorkspaceOptions,
  workspaceViewer,
} from "@/lib/student/workspace-options";
import { ArrowUpRight, CheckCircle2, FileText, UserRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/dashboard/empty-state";
import { DetailBackLink } from "@/components/opportunities/opportunity-detail";
import {
  applicationDateLabel,
  deadlineLabel,
  formatOpportunityDate,
  formatOpportunityEnum,
  getOpportunityOpening,
} from "@/components/opportunities/opportunity-presentation";
import { StudentApplicationForm } from "@/components/student/student-application-form";
import { ExternalApplicationConfirmationForm } from "@/components/student/external-application-confirmation-form";
import { startApplicationWorkspace } from "@/app/dashboard/student/applications/workspace-actions";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
import { prisma } from "@/lib/db/prisma";
import {
  getApplyPageDecision,
  getEffectiveApplicationMethod,
} from "@/lib/student/application-workspace";
import {
  isStudentOpportunitySubmittable,
  studentAccessiblePreparationOpportunityWhere,
  studentPreparationOpportunityWhere,
} from "@/lib/opportunities/student-visibility";
import {
  directoryHref,
  directoryReturnParams,
  type DirectorySearchParams,
} from "@/lib/student/opportunity-filters";
import { isSafeExternalUrl } from "@/lib/security/safe-url";

type StudentOpportunityApplyPageProps = {
  params: Promise<{
    opportunityId: string;
  }>;
  searchParams: Promise<DirectorySearchParams>;
};

export default async function StudentOpportunityApplyPage({
  params,
  searchParams,
}: StudentOpportunityApplyPageProps) {
  const { userId } = await assertStudentAccess();
  const { opportunityId } = await params;
  const query = await searchParams;
  const now = new Date();
  const user = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(user.studentProfile);
  const opportunity = await prisma.opportunity.findFirst({
    where: profile
      ? studentAccessiblePreparationOpportunityWhere(
          opportunityId,
          profile.id,
          now,
        )
      : studentPreparationOpportunityWhere(opportunityId, now),
    select: {
      applicationMethod: true,
      availabilityStatus: true,
      relationshipType: true,
      officialApplicationUrl: true,
      officialSourceUrl: true,
      id: true,
      title: true,
      deadline: true,
      endsAt: true,
      opensAt: true,
      isRolling: true,
      location: true,
      remoteType: true,
      paidStatus: true,
      sourceType: true,
      status: true,
      studentOrganizationName: true,
      studentOwnerProfileId: true,
      verificationStatus: true,
      visibility: true,
      organization: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!opportunity) {
    notFound();
  }

  const existingApplication = profile
    ? await prisma.application.findUnique({
        where: {
          studentProfileId_opportunityId: {
            studentProfileId: profile.id,
            opportunityId: opportunity.id,
          },
        },
        select: {
          id: true,
          status: true,
          applicationMethod: true,
          submittedAt: true,
          resumeId: true,
        },
      })
    : null;

  // A URL alone cannot establish that an application was submitted.
  const isSuccess =
    query.success === "1" && Boolean(existingApplication?.submittedAt);
  const external = existingApplication?.applicationMethod === "EXTERNAL_PORTAL";
  const submissionAllowed = isStudentOpportunitySubmittable(
    opportunity,
    profile?.id ?? "",
    now,
  );
  const decision = getApplyPageDecision({
    applicationMethod: getEffectiveApplicationMethod(
      opportunity.relationshipType,
      opportunity.applicationMethod,
    ),
    existingStatus: existingApplication?.status ?? null,
    submissionAllowed,
  });
  const isAlreadyApplied = decision.kind === "BLOCKED";
  // Pin the plan's own attachment even when it falls beyond the first page.
  // The owner-scoped reader also supplies the filename shown after submission.
  const resumes =
    profile &&
    (decision.kind === "INTERNAL_SUBMISSION" || existingApplication?.resumeId)
      ? await readWorkspaceOptions(
          profile.id,
          { kind: "resume", page: 1, search: "" },
          existingApplication?.resumeId,
        )
      : emptyWorkspaceOptions;
  const viewer = profile ? workspaceViewer(userId, profile.id) : "";
  const officialApplicationUrl = isSafeExternalUrl(
    opportunity.officialApplicationUrl,
  )
    ? opportunity.officialApplicationUrl
    : null;
  const officialSourceUrl = isSafeExternalUrl(opportunity.officialSourceUrl)
    ? opportunity.officialSourceUrl
    : null;
  const preparationOnly = decision.kind === "PREPARATION_ONLY";
  const opening = getOpportunityOpening(opportunity, now);
  const organizationName =
    opportunity.studentOrganizationName ?? opportunity.organization.name;
  const isPrivateStudentOpportunity =
    opportunity.visibility === "STUDENT_PRIVATE";
  const externalSubmissionUrl = isPrivateStudentOpportunity
    ? officialSourceUrl
    : officialApplicationUrl;
  const sourceLinkLabel = isPrivateStudentOpportunity
    ? "Open student-provided link"
    : "View official source";

  const detailPath = `/dashboard/student/opportunities/${opportunity.id}`;
  const returnParams = directoryReturnParams(query, "student");
  const detailHref = directoryHref(detailPath, returnParams);
  const applicationPath = existingApplication
    ? `/dashboard/student/applications/${existingApplication.id}`
    : "/dashboard/student/applications";
  return (
    <div className="mx-auto max-w-4xl space-y-5 [overflow-wrap:anywhere]">
      <DetailBackLink
        back={{ href: detailHref, label: "Back to opportunity" }}
      />
      <header className="space-y-3 pb-2">
        <p className="fp-overline">
          {isSuccess || isAlreadyApplied
            ? "Application status"
            : preparationOnly
              ? "Prepare an application"
              : "Apply"}{" "}
          · {organizationName}
        </p>
        <h1 className="font-display text-4xl leading-[1.08] tracking-tight sm:text-5xl">
          {opportunity.title}
        </h1>
        {isPrivateStudentOpportunity ? (
          <p className="w-fit rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
            Private · Student-added link · Not verified by FP
          </p>
        ) : null}
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          {isPrivateStudentOpportunity ? (
            <li>Confirm dates with the host</li>
          ) : opening || opportunity.opensAt ? (
            <li>
              {applicationDateLabel(
                opportunity.opensAt,
                opening,
                submissionAllowed,
              )}
            </li>
          ) : null}
          <li className="text-balance font-bold text-primary">
            {isPrivateStudentOpportunity && opportunity.deadline
              ? "Deadline you entered · "
              : null}
            {deadlineLabel(opportunity)}
          </li>
          {[
            opportunity.location,
            opportunity.remoteType,
            opportunity.paidStatus,
          ].map((value, index) => value && <li key={index}>{value}</li>)}
        </ul>
      </header>
      {isSuccess || isAlreadyApplied ? (
        <section
          className={`workspace-panel space-y-4 ${isSuccess ? "bg-[var(--fp-sage)]" : ""}`}
        >
          {existingApplication?.submittedAt ? (
            <CheckCircle2
              aria-hidden="true"
              size={30}
              className="text-primary"
            />
          ) : (
            <FileText aria-hidden size={30} className="text-primary" />
          )}
          <h2 className="workspace-title">
            {isSuccess
              ? external
                ? "External submission recorded"
                : "Application submitted"
              : existingApplication?.submittedAt
                ? "Application already submitted"
                : "Existing application"}
          </h2>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            {existingApplication?.submittedAt
              ? external
                ? `You reported submitting this application outside Future Physicians on ${formatOpportunityDate(existingApplication.submittedAt)}. FP cannot confirm receipt by the host.`
                : `You submitted this application through Future Physicians on ${formatOpportunityDate(existingApplication.submittedAt)}.`
              : existingApplication
                ? `The status is ${formatOpportunityEnum(existingApplication.status).toLowerCase()}. Open your workspace to review the next step.`
                : "View your applications to review the next step."}
          </p>
          {resumes.selected?.label ? (
            <p className="text-sm">
              Attached resume · {resumes.selected.label}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Link className="workspace-action" href={applicationPath}>
              Open workspace
            </Link>
            <Link
              className="workspace-secondary"
              href="/dashboard/student/applications"
            >
              View all applications
            </Link>
          </div>
        </section>
      ) : !profile ? (
        <section className="space-y-4">
          <EmptyState
            description="Complete your student profile to prepare an application and track its status."
            icon={UserRound}
            title="Complete your profile first"
          />
          <Link
            className="workspace-action"
            href={`/dashboard/student/onboarding?returnTo=${encodeURIComponent(directoryHref(detailPath + "/apply", returnParams))}`}
          >
            Complete profile
          </Link>
        </section>
      ) : preparationOnly ? (
        <section className="workspace-panel space-y-4">
          <FileText aria-hidden="true" className="text-primary" />
          <h2 className="workspace-title">Prepare your materials</h2>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            {isPrivateStudentOpportunity
              ? "Check the host’s opening date."
              : opening?.message}{" "}
            You can organize documents and set a target date now. Return after
            applications open to submit or confirm a host submission.
          </p>
          <div className="flex flex-wrap gap-3">
            {existingApplication ? (
              <Link className="workspace-action" href={applicationPath}>
                Continue preparation
              </Link>
            ) : (
              <form action={startApplicationWorkspace}>
                <input
                  name="opportunityId"
                  type="hidden"
                  value={opportunity.id}
                />
                <SubmitAction pendingLabel="Preparing…">
                  Start preparation
                </SubmitAction>
              </form>
            )}
            {officialSourceUrl ? (
              <a
                className="workspace-secondary"
                href={officialSourceUrl}
                rel="noreferrer"
                target="_blank"
              >
                {sourceLinkLabel} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </section>
      ) : decision.kind === "EXTERNAL_CONFIRMATION" && externalSubmissionUrl ? (
        <section className="border-t border-border pt-6">
          <ExternalApplicationConfirmationForm
            directoryQuery={returnParams.toString()}
            officialApplicationUrl={externalSubmissionUrl}
            opportunityId={opportunity.id}
            studentProvided={isPrivateStudentOpportunity}
          />
        </section>
      ) : decision.kind === "EXTERNAL_CONFIRMATION" ? (
        <EmptyState
          description={
            isPrivateStudentOpportunity
              ? "The private link is missing or invalid. Review your source before confirming a submission."
              : "The host link is missing or invalid. Return to the opportunity and report the issue for review."
          }
          icon={FileText}
          title={
            isPrivateStudentOpportunity
              ? "Private link unavailable"
              : "Official application link unavailable"
          }
        />
      ) : resumes.items.length === 0 ? (
        <section className="space-y-4">
          <EmptyState
            description="Upload a PDF or DOCX resume to your profile, then return to apply."
            icon={FileText}
            title="Upload a resume first"
          />
          <Link
            className="workspace-action"
            href="/dashboard/student/profile#resume"
          >
            Go to resume upload
          </Link>
        </section>
      ) : (
        <section className="border-t border-border pt-6">
          <h2 className="workspace-title mb-5">
            Apply through Future Physicians
          </h2>
          <StudentApplicationForm
            organizationName={organizationName}
            opportunityTitle={opportunity.title}
            key={viewer + opportunity.id}
            detailHref={detailHref}
            directoryQuery={returnParams.toString()}
            opportunityId={opportunity.id}
            recommendationSource={
              query.source === "recommendation" ? "recommendation" : ""
            }
            resumes={resumes}
            resumeViewer={viewer}
            missingAttachment={Boolean(
              existingApplication?.resumeId && !resumes.selected,
            )}
          />
        </section>
      )}
    </div>
  );
}
