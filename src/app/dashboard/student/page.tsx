import { programVisibleSince } from "@/lib/opportunities/program-end";
import {
  dashboardUrgentTasks,
  readTaskSummaries,
} from "@/lib/student/task-summary";
import { workspaceOpportunityAccess } from "@/lib/student/owned-records";
import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import { StudentPlanner } from "@/components/dashboard/student-planner";
import { StudentWelcome } from "@/components/dashboard/welcome";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import {
  ArrowRight,
  CalendarClock,
  ClipboardCheck,
  FileText,
  ListChecks,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

import { startApplicationWorkspace } from "@/app/dashboard/student/applications/workspace-actions";
import {
  dismissRecommendation,
  saveOpportunity,
} from "@/app/dashboard/student/saved/actions";
import { EligibilityBadge } from "@/components/opportunities/eligibility-badge";
import { getOpportunityOpening } from "@/components/opportunities/opportunity-presentation";
import { OpportunityRelationshipBadge } from "@/components/opportunities/opportunity-relationship-badge";
import {
  RecommendationEventTracker,
  TrackedRecommendationLink,
} from "@/components/student/recommendation-event-tracker";
import { StudentResumeManager } from "@/components/student/student-resume-manager";
import { prisma } from "@/lib/db/prisma";
import { getRecommendationExplanation } from "@/lib/matching/explanations";
import {
  formatGradeLevelCode,
  gradeLevelCodes,
  parseGradeLevelCode,
} from "@/lib/matching/grade-levels";
import { studentOpportunityTypeOptions } from "@/lib/student/opportunity-filters";
import {
  getRecommendedOpportunities,
  recommendationSections,
  type Section,
} from "@/lib/matching/recommendations";
import {
  isStudentOpportunitySubmittable,
  studentDirectoryOpportunityWhere,
} from "@/lib/opportunities/student-visibility";
import {
  getApplicationTaskHref,
  getTaskWhyItMatters,
} from "@/lib/student/application-tasks";
import { canSubmitExistingApplication } from "@/lib/student/application-workspace";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getStudentNotificationPreference } from "@/lib/student/notification-preferences";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getStudentProfileCompletion } from "@/lib/student/profile-completion";
import { buildResumePresentation } from "@/lib/student/resume-presentation";
import { getResumeAlignmentOpportunities } from "@/lib/student/resume-review-data";

export const runtime = "nodejs";

const workspaceStatuses = new Set<ApplicationStatus>([
  "DRAFT",
  "SAVED",
  "PLANNING",
  "PREPARING",
  "WAITING_FOR_RECOMMENDATION",
  "READY_TO_SUBMIT",
]);

function formatDate(value: Date | null) {
  if (!value) return "No date set";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(value);
}

function formatStatus(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default async function StudentDashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ picks?: string; grade?: string; topic?: string }>;
} = {}) {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const profileCompletion = getStudentProfileCompletion(user.studentProfile);
  const profile = profileCompletion.isComplete ? user.studentProfile : null;
  const now = new Date();
  const query = await searchParams;
  const section =
    (Object.keys(recommendationSections) as Section[]).find(
      (key) => key === query?.picks,
    ) ?? "all";
  if (!profile) {
    const grade = parseGradeLevelCode(
      typeof query?.grade === "string" ? query.grade : null,
    );
    const topic =
      studentOpportunityTypeOptions.find((t) => t === query?.topic) ?? null;
    const ideas = await getRecommendedOpportunities(null, {
      now,
      quick: { grade, topic },
    });
    return (
      <div className="space-y-5">
        <StudentWelcome hasProfile={Boolean(user.studentProfile)} />
        <section className="workspace-panel scroll-mt-24" id="ideas">
          <h2 className="workspace-title">Try a few ideas</h2>
          <p className="my-3 text-sm text-muted-foreground">
            Choose a grade and interest for this visit. Check each host’s
            requirements before applying.
          </p>
          <form
            className="flex flex-wrap gap-3 items-end"
            action="/dashboard/student#ideas"
            method="get"
          >
            <label className="text-sm">
              Education level
              <select
                className="workspace-field mt-1"
                name="grade"
                defaultValue={grade ?? ""}
              >
                <option value="">Any level</option>
                {gradeLevelCodes.map((c) => (
                  <option value={c} key={c}>
                    {formatGradeLevelCode(c)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Category
              <select
                className="workspace-field mt-1"
                name="topic"
                defaultValue={topic ?? ""}
              >
                <option value="">Open to anything</option>
                {studentOpportunityTypeOptions.map((t) => (
                  <option value={t} key={t}>
                    {formatStatus(t)}
                  </option>
                ))}
              </select>
            </label>
            <button className="workspace-action">Show ideas</button>
          </form>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {ideas.slice(0, 3).map(({ opportunity: o }) => (
              <Link
                key={o.id}
                prefetch={false}
                className="rounded-xl border border-border p-4 hover:bg-muted/40"
                href={"/dashboard/student/opportunities/" + o.id}
              >
                <span className="text-xs text-muted-foreground">
                  {o.organization.name}
                </span>
                <span className="block mt-1 font-semibold">{o.title}</span>
                <span className="block mt-2 text-sm">
                  {[
                    o.remoteType,
                    o.paidStatus,
                    o.deadline && "Due " + formatOfficialDeadline(o.deadline),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </Link>
            ))}
          </div>
          {!ideas.length && (
            <SectionEmpty message="No ideas match those choices yet. Try a broader level or category." />
          )}
        </section>
      </div>
    );
  }

  const [
    resume,
    matches,
    applications,
    openingSoon,
    preferences,
    alignmentOpportunities,
    savedDeadlines,
    activeDeadlines,
  ] = await Promise.all([
    prisma.resume.findFirst({
      where: { studentProfileId: profile.id },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      select: {
        id: true,
        fileName: true,
        analyzedAt: true,
        parsedText: true,
        parseFailureReason: true,
        parseStatus: true,
        uploadedAt: true,
        updatedAt: true,
      },
    }),
    getRecommendedOpportunities(profile.id, { now, section }),
    prisma.application.findMany({
      where: {
        studentProfileId: profile.id,
        status: { notIn: ["REJECTED", "WITHDRAWN"] },
        opportunity: workspaceOpportunityAccess(profile.id),
      },
      orderBy: [{ lastActivityAt: "desc" }, { id: "asc" }],
      take: 12,
      select: {
        completionPercent: true,
        id: true,
        lastActivityAt: true,
        opportunityId: true,
        status: true,
        opportunity: {
          select: {
            applicationMethod: true,
            availabilityStatus: true,
            deadline: true,
            endsAt: true,
            id: true,
            opensAt: true,
            organization: { select: { name: true } },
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
    }),
    prisma.opportunity.findMany({
      where: {
        AND: [studentDirectoryOpportunityWhere(now)],
        availabilityStatus: "OPENING_SOON",
        savedByStudents: {
          some: { studentProfileId: profile.id, dismissedAt: null },
        },
      },
      orderBy: [{ opensAt: "asc" }, { deadline: "asc" }, { id: "asc" }],
      take: 4,
      select: {
        availabilityStatus: true,
        deadline: true,
        endsAt: true,
        id: true,
        opensAt: true,
        organization: { select: { name: true } },
        savedByStudents: {
          where: { studentProfileId: profile.id, dismissedAt: null },
          select: { followReopening: true },
        },
        applications: {
          where: {
            studentProfileId: profile.id,
            status: {
              in: [
                "DRAFT",
                "SAVED",
                "PLANNING",
                "PREPARING",
                "WAITING_FOR_RECOMMENDATION",
                "READY_TO_SUBMIT",
              ],
            },
          },
          select: { id: true },
          take: 1,
        },
        specialty: true,
        title: true,
      },
    }),
    getStudentNotificationPreference(profile.id),
    getResumeAlignmentOpportunities(profile.id),
    prisma.savedOpportunity.findMany({
      where: {
        studentProfileId: profile.id,
        dismissedAt: null,
        opportunity: {
          AND: [studentDirectoryOpportunityWhere(now)],
          deadline: { gte: now },
        },
      },
      orderBy: [{ opportunity: { deadline: "asc" } }, { id: "asc" }],
      take: 5,
      select: {
        opportunity: { select: { id: true, title: true, deadline: true } },
      },
    }),
    prisma.application.findMany({
      where: {
        studentProfileId: profile.id,
        status: { in: [...workspaceStatuses] },
        opportunity: {
          ...workspaceOpportunityAccess(profile.id),
          AND: [
            {
              OR: [
                { visibility: "STUDENT_PRIVATE" },
                { endsAt: null },
                { endsAt: { gte: programVisibleSince(now) } },
              ],
            },
          ],
          deadline: { gte: now },
        },
      },
      orderBy: [{ opportunity: { deadline: "asc" } }, { id: "asc" }],
      take: 5,
      select: {
        id: true,
        opportunity: { select: { id: true, title: true, deadline: true } },
      },
    }),
  ]);
  const recommendations = matches.slice(0, 6);
  const timezone = preferences.timezone ?? "America/Chicago";
  const deadlines = [
    ...activeDeadlines.flatMap(({ id, opportunity }) =>
      opportunity.deadline
        ? [
            {
              id: opportunity.id,
              title: opportunity.title,
              href: `/dashboard/student/applications/${id}`,
              date: opportunity.deadline,
              source: "Application" as const,
            },
          ]
        : [],
    ),
    ...savedDeadlines.flatMap(({ opportunity }) =>
      opportunity.deadline &&
      !activeDeadlines.some(
        (active) => active.opportunity.id === opportunity.id,
      )
        ? [
            {
              id: opportunity.id,
              title: opportunity.title,
              href: `/dashboard/student/opportunities/${opportunity.id}`,
              date: opportunity.deadline,
              source: "Saved" as const,
            },
          ]
        : [],
    ),
  ]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 5);

  const resumePresentation = resume
    ? buildResumePresentation({
        alignmentOpportunities,
        analyzedAt: resume.analyzedAt,
        parsedText: resume.parsedText,
        parseStatus: resume.parseStatus,
        uploadedAt: resume.uploadedAt,
      })
    : null;
  const [summaries, urgent] = await Promise.all([
    readTaskSummaries({
      studentProfileId: profile.id,
      now,
      timezone,
      applications: applications.map((application) => ({
        id: application.id,
        opportunityId: application.opportunityId,
        completionPercent: application.completionPercent,
        canSubmit:
          canSubmitExistingApplication(application.status) &&
          isStudentOpportunitySubmittable(
            application.opportunity,
            profile.id,
            now,
          ),
      })),
    }),
    dashboardUrgentTasks(
      profile.id,
      applications.map((application) => application.id),
    ),
  ]);
  const applicationSummaries = applications.flatMap((application) => {
    const summary = summaries.get(application.id);
    return summary
      ? [
          {
            ...application,
            ...summary,
            organizationName:
              application.opportunity.studentOrganizationName ??
              application.opportunity.organization.name,
          },
        ]
      : [];
  });
  const recentWorkspace = applicationSummaries.find(
    (application) =>
      workspaceStatuses.has(application.status) &&
      application.hasStructuredPlan,
  );
  const urgentTasks = urgent.flatMap((task) => {
    const application = applicationSummaries.find(
      (app) => app.id === task.applicationId,
    );
    return application
      ? [
          {
            ...task,
            opportunityId: application.opportunityId,
            opportunityTitle: application.opportunity.title,
            organizationName: application.organizationName,
          },
        ]
      : [];
  });

  return (
    <div className="space-y-5 sm:space-y-6">
      <StudentPlanner
        firstName={user.firstName}
        deadlines={deadlines}
        tasks={urgentTasks.map((task) => ({
          id: task.id,
          title: task.title,
          href: getApplicationTaskHref(task, task.opportunityId),
          due: task.dueAt ? formatDate(task.dueAt) : "Plan next",
          required: task.required,
          opportunity: task.opportunityTitle + " · " + task.organizationName,
          reason: getTaskWhyItMatters(task, now, timezone),
        }))}
      />

      {recentWorkspace && (
        <section className="workspace-panel flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 max-w-xl grow">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              Continue where you left off · {recentWorkspace.organizationName}
            </p>
            <h2 className="workspace-title">
              {recentWorkspace.opportunity.title}
            </h2>
            {recentWorkspace.opportunity.visibility === "STUDENT_PRIVATE" ? (
              <PrivateOpportunityLabels />
            ) : null}
            <progress
              className="workspace-progress mt-3"
              value={recentWorkspace.progress.percent}
              max="100"
              aria-label="Application readiness"
            />
            <p className="mt-2 text-sm">
              {recentWorkspace.progress.percent}% ready
              {recentWorkspace.nextAction
                ? " · Next up — " + recentWorkspace.nextAction.task.title
                : " · All required tasks complete"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatStatus(recentWorkspace.status)} · Deadline{" "}
              {recentWorkspace.opportunity.deadline
                ? formatOfficialDeadline(recentWorkspace.opportunity.deadline)
                : "No date set"}
            </p>
          </div>
          <Link
            className="workspace-action"
            href={`/dashboard/student/applications/${recentWorkspace.id}`}
            prefetch={false}
          >
            Continue workspace <ArrowRight aria-hidden size={16} />
          </Link>
        </section>
      )}
      <DashboardSection
        actionHref="/dashboard/student/opportunities"
        actionLabel="Browse all"
        description="We use your profile, skills, saves and recent activity. Hosts decide eligibility."
        icon={Sparkles}
        title="Recommended opportunities"
      >
        <nav
          id="picks"
          aria-label="Recommendation categories"
          className="mb-3 scroll-mt-24 flex flex-wrap gap-2"
        >
          {Object.entries(recommendationSections).map(([key, label]) => (
            <Link
              key={key}
              aria-current={section === key ? "page" : undefined}
              prefetch={false}
              href={"/dashboard/student?picks=" + key + "#picks"}
              className={
                section === key ? "workspace-action" : "workspace-secondary"
              }
            >
              {label}
            </Link>
          ))}
        </nav>
        <p className="mb-4 text-sm text-muted-foreground">
          {
            {
              near: "In-person or hybrid options in your state. Confirm travel distance with the host.",
              free: "Programs explicitly marked free. Travel and supplies may cost extra.",
              saved:
                "More in the same category or specialty as your recent saves.",
              new: "Published in the last seven days.",
              closing: "Deadlines in the next two weeks.",
              paid: "Opportunities offering wages or a stipend.",
              opening: "Programs marked as opening soon.",
              remote: "Opportunities available online.",
              all: "We rotate hosts and leave out applications, saved listings and dismissed suggestions.",
            }[section]
          }{" "}
          <Link className="underline" href="/dashboard/student/profile">
            Edit preferences
          </Link>
        </p>
        {recommendations.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            <RecommendationEventTracker
              events={recommendations.map(({ match, opportunity }) => ({
                eventType: "IMPRESSION",
                matchScore: match.score,
                opportunityId: opportunity.id,
                source: "student_dashboard_recommendation",
              }))}
            />
            {recommendations.map(({ eligibility, match, opportunity }) => {
              const explanation = getRecommendationExplanation(match);
              return (
                <article
                  className="flex flex-col items-start rounded-xl border border-border p-4"
                  key={opportunity.id}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <EligibilityBadge
                      category={eligibility.category}
                      insufficientInformation={
                        eligibility.insufficientInformation
                      }
                    />
                    <OpportunityRelationshipBadge
                      relationshipType={opportunity.relationshipType}
                    />
                  </div>
                  <p className="mt-4 text-xs font-medium text-muted-foreground">
                    {opportunity.organization.name}
                  </p>
                  <h3 className="mt-1 font-semibold">{opportunity.title}</h3>
                  <p className="mt-1 text-xs">
                    {[
                      opportunity.remoteType,
                      opportunity.location,
                      opportunity.paidStatus,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                    {(explanation.whyRecommended.length > 0
                      ? explanation.whyRecommended.slice(0, 2)
                      : [
                          "An option to explore while you refine your preferences.",
                        ]
                    ).map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                  <p className="mt-auto pt-3 text-xs font-medium text-muted-foreground">
                    {getOpportunityOpening(opportunity, now)?.label ??
                      (opportunity.deadline
                        ? `Deadline ${formatOfficialDeadline(opportunity.deadline)}`
                        : "No published deadline")}
                  </p>
                  <TrackedRecommendationLink
                    className="workspace-secondary mt-4"
                    href={`/dashboard/student/opportunities/${opportunity.id}?source=recommendation`}
                    matchScore={match.score}
                    opportunityId={opportunity.id}
                    source="student_dashboard_recommendation"
                  >
                    View details
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </TrackedRecommendationLink>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <form action={saveOpportunity}>
                      <input
                        name="opportunityId"
                        type="hidden"
                        value={opportunity.id}
                      />
                      <button className="workspace-secondary" type="submit">
                        Save
                      </button>
                    </form>
                    <form action={dismissRecommendation}>
                      <input
                        name="opportunityId"
                        type="hidden"
                        value={opportunity.id}
                      />
                      <button className="workspace-secondary" type="submit">
                        Dismiss
                      </button>
                    </form>
                    <form action={startApplicationWorkspace}>
                      <input
                        name="opportunityId"
                        type="hidden"
                        value={opportunity.id}
                      />
                      <button className="workspace-action" type="submit">
                        Start preparation
                      </button>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <SectionEmpty message="No new suggestions here yet. Try another category or update your preferences." />
        )}
      </DashboardSection>

      <DashboardSection
        actionHref="/dashboard/student/saved"
        actionLabel="View saved"
        description="Saved opportunities that are not accepting submissions yet."
        icon={CalendarClock}
        title="Not yet open"
      >
        {openingSoon.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {openingSoon.map((opportunity) => (
              <article
                className="rounded-lg border border-border bg-muted/20 p-4"
                key={opportunity.id}
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  {getOpportunityOpening(opportunity, now)?.label}
                </p>
                <h3 className="mt-2 font-semibold">{opportunity.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {opportunity.organization.name}
                </p>
                <p className="mt-3 text-xs text-muted-foreground">
                  {opportunity.savedByStudents[0]?.followReopening
                    ? "Following for an opening alert"
                    : opportunity.savedByStudents.length > 0
                      ? "Saved by you"
                      : opportunity.specialty
                        ? `Relevant to ${opportunity.specialty}`
                        : "Relevant to your profile"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Preparation:{" "}
                  {opportunity.applications.length > 0
                    ? "workspace started"
                    : "not started"}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    prefetch={false}
                    className="workspace-secondary"
                    href={`/dashboard/student/opportunities/${opportunity.id}`}
                  >
                    View details
                  </Link>
                  {opportunity.applications[0] ? (
                    <Link
                      prefetch={false}
                      className="workspace-action"
                      href={`/dashboard/student/applications/${opportunity.applications[0].id}`}
                    >
                      Continue preparation
                    </Link>
                  ) : (
                    <form action={startApplicationWorkspace}>
                      <input
                        name="opportunityId"
                        type="hidden"
                        value={opportunity.id}
                      />
                      <button className="workspace-action" type="submit">
                        Start preparation
                      </button>
                    </form>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <SectionEmpty message="Opportunities you follow or that match your interests will appear here before they open." />
        )}
      </DashboardSection>

      <DashboardSection
        actionHref="/dashboard/student/applications"
        actionLabel="View all applications"
        description="Your most recent applications and what to do next."
        icon={ClipboardCheck}
        title="Your applications"
      >
        {applicationSummaries.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {applicationSummaries.slice(0, 6).map((application) => (
              <article
                className="rounded-lg border border-border bg-background p-4"
                key={application.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium">
                    {formatStatus(application.status)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {application.progress.percent}% complete
                  </span>
                </div>
                <progress
                  className="workspace-progress mt-3"
                  value={application.progress.percent}
                  max="100"
                  aria-label={application.opportunity.title + " progress"}
                />
                <h3 className="mt-3 font-semibold">
                  {application.opportunity.title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {application.organizationName}
                </p>
                {application.opportunity.visibility === "STUDENT_PRIVATE" ? (
                  <PrivateOpportunityLabels />
                ) : null}
                <p className="mt-3 text-sm text-muted-foreground">
                  {application.nextAction
                    ? `Next: ${application.nextAction.task.title}`
                    : "No required preparation task is currently open."}
                </p>
                <Link
                  prefetch={false}
                  className="workspace-secondary mt-4"
                  href={`/dashboard/student/applications/${application.id}`}
                >
                  Open workspace
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <SectionEmpty message="You do not have an active application yet." />
        )}
      </DashboardSection>

      <DashboardSection
        description="Finish the reusable pieces that make every application faster."
        icon={FileText}
        title="Application readiness"
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <ReadinessCard
            complete={Boolean(profile.school && profile.gradeYear)}
            detail={
              profile.school && profile.gradeYear
                ? "School and education level saved"
                : "Add school and education level"
            }
            href="/dashboard/student/profile"
            label="Basic profile"
          />
          <ReadinessCard
            complete={
              profile.interestedSpecialties.length > 0 &&
              profile.opportunityTypes.length > 0
            }
            detail="Healthcare interests and opportunity types"
            href="/dashboard/student/profile"
            label="Opportunity preferences"
          />
          <ReadinessCard
            complete={Boolean(resume)}
            detail={resume ? resume.fileName : "Upload a PDF or DOCX"}
            href="/dashboard/student#resume"
            label="Resume"
          />
          <ReadinessCard
            complete={profile.availability.length > 0}
            detail={
              profile.availability.length > 0
                ? "General availability saved"
                : "Add reusable availability"
            }
            href="/dashboard/student/profile"
            label="General availability"
          />
        </div>
        <div className="mt-5">
          <StudentResumeManager
            hasProfile
            resume={
              resume
                ? {
                    alignments: resumePresentation?.alignments ?? [],
                    extractedSections:
                      resumePresentation?.extractedSections ?? null,
                    fileName: resume.fileName,
                    id: resume.id,
                    parseFailureReason: resume.parseFailureReason,
                    parseStatus: resume.parseStatus,
                    review: resumePresentation?.review ?? null,
                    uploadedAt: resume.uploadedAt,
                    updatedAt: resume.updatedAt,
                  }
                : null
            }
          />
        </div>
      </DashboardSection>
    </div>
  );
}

function DashboardSection({
  actionHref,
  actionLabel,
  children,
  description,
  icon: Icon,
  title,
}: {
  actionHref?: string;
  actionLabel?: string;
  children: React.ReactNode;
  description: string;
  icon: typeof ListChecks;
  title: string;
}) {
  return (
    <section className="workspace-panel">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-primary">
            <Icon aria-hidden="true" className="h-5 w-5" />
          </div>
          <div>
            <h2 className="workspace-title">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        {actionHref && actionLabel ? (
          <Link
            className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-primary hover:underline"
            href={actionHref}
          >
            {actionLabel}
          </Link>
        ) : null}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function SectionEmpty({ message }: { message: string }) {
  return (
    <p className="rounded-lg border border-dashed border-border bg-muted/20 p-4 text-sm leading-6 text-muted-foreground">
      {message}
    </p>
  );
}

function PrivateOpportunityLabels() {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      <span className="workspace-badge workspace-info">Private</span>
      <span className="workspace-badge workspace-flag">Not verified</span>
    </div>
  );
}

function ReadinessCard({
  complete,
  detail,
  href,
  label,
}: {
  complete: boolean;
  detail: string;
  href: string;
  label: string;
}) {
  return (
    <Link
      className="rounded-lg border border-border bg-muted/20 p-4 transition hover:bg-muted"
      href={href}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {complete ? "Ready" : "Needs attention"}
      </p>
      <h3 className="mt-2 font-semibold">{label}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
    </Link>
  );
}
