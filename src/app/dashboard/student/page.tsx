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
import { ArrowRight } from "lucide-react";
import { SaveHeart } from "@/components/opportunities/save-heart";
import { SubmitAction } from "@/components/dashboard/submit-action";
import styles from "./home.module.css";
import Link from "next/link";

import { startApplicationWorkspace } from "@/app/dashboard/student/applications/workspace-actions";
import {
  dismissRecommendation,
  saveOpportunity,
} from "@/app/dashboard/student/saved/actions";
import { getOpportunityOpening } from "@/components/opportunities/opportunity-presentation";
import {
  ApplicationSnapshot,
  ContinueWorkspace,
  DashboardSection,
  Recommendation,
  RecommendationCategories,
  ReadinessCard,
  SectionEmpty,
  formatDate,
  formatStatus,
} from "./home-content";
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
  groupOrderedApplicationTasks,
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
        <section className={styles.ideas} id="ideas">
          <h2 className="workspace-title">Try a few ideas</h2>
          <p className="my-3 text-sm text-muted-foreground">
            Choose a grade and interest for this visit. Check each host’s
            requirements before applying.
          </p>
          <form
            className="workspace-filters"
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
          <div className={styles.ideaList}>
            {ideas.slice(0, 3).map(({ opportunity: o }) => (
              <Link
                key={o.id}
                prefetch={false}
                href={"/dashboard/student/opportunities/" + o.id}
              >
                <span className="text-xs text-muted-foreground">
                  {o.organization.name}
                </span>
                <strong>{o.title}</strong>
                <span className="block mt-2 text-sm">
                  {[
                    o.remoteType,
                    o.paidStatus,
                    o.deadline && "Due " + formatOfficialDeadline(o.deadline),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <ArrowRight size={18} aria-hidden />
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

  const taskGroups = groupOrderedApplicationTasks(urgentTasks, now, timezone);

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
          priority: taskGroups.overdue.includes(task)
            ? "overdue"
            : taskGroups.today.includes(task)
              ? "today"
              : undefined,
          reason: getTaskWhyItMatters(task, now, timezone),
        }))}
      />

      {recentWorkspace && (
        <ContinueWorkspace
          recentWorkspace={recentWorkspace}
          taskInPlanner={urgentTasks.some(
            (task) => task.id === recentWorkspace.nextAction?.task.id,
          )}
        />
      )}
      <DashboardSection
        actionHref="/dashboard/student/opportunities"
        actionLabel="Browse all"
        description="We use your profile, skills, saves and recent activity. Hosts decide eligibility."
        title="Recommended opportunities"
      >
        <RecommendationCategories
          section={section}
          recommendationSections={recommendationSections}
        />
        {recommendations.length > 0 ? (
          <div className={styles.suggestions}>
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
                <Recommendation
                  key={opportunity.id}
                  opportunity={opportunity}
                  now={now}
                  category={eligibility.category}
                  insufficientInformation={eligibility.insufficientInformation}
                  reasons={explanation.whyRecommended}
                >
                  <TrackedRecommendationLink
                    className="workspace-link"
                    href={`/dashboard/student/opportunities/${opportunity.id}?source=recommendation`}
                    matchScore={match.score}
                    opportunityId={opportunity.id}
                    source="student_dashboard_recommendation"
                  >
                    View details
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </TrackedRecommendationLink>
                  <form action={saveOpportunity}>
                    <input
                      name="opportunityId"
                      type="hidden"
                      value={opportunity.id}
                    />
                    <SubmitAction
                      pendingLabel="Saving…"
                      className="workspace-secondary"
                      label={"Save " + opportunity.title}
                    >
                      <SaveHeart size={18} />
                      Save
                    </SubmitAction>
                  </form>
                  <form action={dismissRecommendation}>
                    <input
                      name="opportunityId"
                      type="hidden"
                      value={opportunity.id}
                    />
                    <SubmitAction
                      pendingLabel="Dismissing…"
                      className={styles.dismiss}
                      label={"Dismiss " + opportunity.title}
                    >
                      Dismiss
                    </SubmitAction>
                  </form>
                  <form action={startApplicationWorkspace}>
                    <input
                      name="opportunityId"
                      type="hidden"
                      value={opportunity.id}
                    />
                    <SubmitAction
                      pendingLabel="Starting…"
                      label={"Start preparation for " + opportunity.title}
                    >
                      Start preparation
                    </SubmitAction>
                  </form>
                </Recommendation>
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
        title="Not yet open"
      >
        {openingSoon.length > 0 ? (
          <div className={styles.upcoming}>
            {openingSoon.map((opportunity) => (
              <article key={opportunity.id}>
                <div>
                  <p className="text-sm font-semibold text-primary">
                    {getOpportunityOpening(opportunity, now)?.label}
                  </p>
                  <h3 className="mt-2 workspace-title">{opportunity.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {opportunity.organization.name}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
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
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    prefetch={false}
                    className="workspace-link"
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
                      <SubmitAction
                        pendingLabel="Starting…"
                        label={"Start preparation for " + opportunity.title}
                      >
                        Start preparation
                      </SubmitAction>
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
        title="Your applications"
      >
        {applicationSummaries.length > 0 ? (
          <div className={styles.applications}>
            {applicationSummaries.slice(0, 6).map((application) => (
              <ApplicationSnapshot
                key={application.id}
                application={application}
                taskAlreadyShown={
                  application.id === recentWorkspace?.id ||
                  urgentTasks.some(
                    (task) => task.id === application.nextAction?.task.id,
                  )
                }
              />
            ))}
          </div>
        ) : (
          <SectionEmpty message="You do not have an active application yet." />
        )}
      </DashboardSection>

      <DashboardSection
        description="Finish the reusable pieces that make every application faster."
        title="Application readiness"
      >
        <div className={styles.readiness}>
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
