import { getApplicationTaskProgress } from "@/lib/student/application-tasks";
import { countRows } from "@/components/dashboard/overview";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { UserRound } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { StudentApplicationList } from "@/components/student/student-application-list";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { getRecordCommentThread } from "@/lib/comments/record-comments";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
import { prisma } from "@/lib/db/prisma";

type StudentApplicationsPageProps = {
  searchParams: Promise<{
    status?: string;
    view?: string;
  }>;
};

const activeStatuses: ApplicationStatus[] = [
  "SAVED",
  "PLANNING",
  "PREPARING",
  "WAITING_FOR_RECOMMENDATION",
  "READY_TO_SUBMIT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "INTERVIEW",
  "WAITLISTED",
  "ACCEPTED",
];
const historyStatuses: ApplicationStatus[] = ["REJECTED", "WITHDRAWN"];
const statusOptions: ApplicationStatus[] = [
  "SAVED",
  "PLANNING",
  "PREPARING",
  "WAITING_FOR_RECOMMENDATION",
  "READY_TO_SUBMIT",
  "WAITLISTED",
  "SUBMITTED",
  "UNDER_REVIEW",
  "INTERVIEW",
  "ACCEPTED",
  "REJECTED",
  "WITHDRAWN",
  "DRAFT",
];
const viewOptions = ["active", "history", "all"] as const;

type ApplicationView = (typeof viewOptions)[number];

function formatStatus(status: ApplicationStatus) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getStatusFilter(value: string | undefined) {
  return value && statusOptions.includes(value as ApplicationStatus)
    ? (value as ApplicationStatus)
    : "";
}

function getViewFilter(value: string | undefined): ApplicationView {
  return value && viewOptions.includes(value as ApplicationView)
    ? (value as ApplicationView)
    : "active";
}

function statusWhereForView(view: ApplicationView) {
  if (view === "active") {
    return activeStatuses;
  }

  if (view === "history") {
    return historyStatuses;
  }

  return undefined;
}

export default async function StudentApplicationsPage({
  searchParams,
}: StudentApplicationsPageProps) {
  const { userId } = await assertStudentAccess();
  const params = await searchParams;
  const view = getViewFilter(params.view);
  const status = getStatusFilter(params.status);
  const user = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(user.studentProfile);

  if (!profile) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <DashboardHeading
          eyebrow="Application tracker"
          title="Applications"
          description="Complete your student profile to start applying for healthcare opportunities."
        />
        <div className="space-y-4">
          <EmptyState
            description="Complete student onboarding before applying to opportunities or tracking application progress."
            icon={UserRound}
            title="Complete your profile first"
          />
          <Link
            prefetch={false}
            className="workspace-action"
            href="/dashboard/student/onboarding"
          >
            Go to onboarding
          </Link>
        </div>
      </div>
    );
  }

  const statusScope = status ? [status] : statusWhereForView(view);
  const where = {
    studentProfileId: profile.id,
    ...(statusScope
      ? {
          status: {
            in: statusScope,
          },
        }
      : {}),
  };

  const [applications, statuses] = await Promise.all([
    prisma.application.findMany({
      where,
      orderBy: [
        {
          submittedAt: "desc",
        },
        {
          createdAt: "desc",
        },
      ],
      select: {
        id: true,
        status: true,
        statement: true,
        completionPercent: true,
        tasks: { select: { required: true, status: true } },
        submittedAt: true,
        createdAt: true,
        resume: {
          select: {
            fileName: true,
          },
        },
        onboardingItems: {
          orderBy: {
            createdAt: "asc",
          },
          select: {
            completedAt: true,
            description: true,
            id: true,
            required: true,
            reviewedAt: true,
            reviewerNotes: true,
            status: true,
            studentNotes: true,
            submittedAt: true,
            title: true,
          },
        },
        interviewRequests: {
          orderBy: {
            createdAt: "desc",
          },
          select: {
            id: true,
            location: true,
            meetingLink: true,
            notes: true,
            selectedSlotId: true,
            status: true,
            studentResponseNotes: true,
            proposedSlots: {
              orderBy: {
                startsAt: "asc",
              },
              select: {
                endsAt: true,
                id: true,
                selected: true,
                startsAt: true,
              },
            },
          },
        },
        serviceHourRecords: {
          orderBy: {
            updatedAt: "desc",
          },
          select: {
            certificateNotes: true,
            certificateStatus: true,
            description: true,
            hours: true,
            id: true,
            verificationNotes: true,
            verificationStatus: true,
            verifiedAt: true,
          },
        },
        opportunity: {
          select: {
            id: true,
            studentOrganizationName: true,
            deadline: true,
            title: true,
            visibility: true,
            organization: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    }),
    prisma.application.groupBy({
      by: ["status"],
      where: { studentProfileId: profile.id },
      _count: { _all: true },
    }),
  ]);
  const totalCount = countRows(statuses);
  const activeCount = countRows(statuses, ...activeStatuses);
  const historyCount = countRows(statuses, ...historyStatuses);
  const feedbackByApplicationId = new Map(
    (
      await prisma.feedback.findMany({
        where: {
          authorId: user.id,
          entityId: {
            in: applications.map((application) => application.id),
          },
          entityType: "APPLICATION",
          feedbackType: "STUDENT_APPLICATION_EXPERIENCE",
        },
        select: {
          entityId: true,
          notes: true,
          rating: true,
        },
      })
    ).map((feedback) => [feedback.entityId, feedback]),
  );
  const applicationsWithThreads = await Promise.all(
    applications.map(async (application) => ({
      ...application,
      progress: getApplicationTaskProgress(
        application.tasks,
        application.completionPercent,
      ),
      feedback: feedbackByApplicationId.get(application.id) ?? null,
      commentThread: await getRecordCommentThread({
        entityId: application.id,
        entityType: "APPLICATION",
      }),
    })),
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Application tracker"
        title="Applications"
        description="Continue a draft, review an interview or log hours for an accepted placement."
      >
        <Link
          href="/dashboard/student/tasks"
          prefetch={false}
          className="workspace-secondary"
        >
          View tasks
        </Link>
        <Link
          href="/dashboard/student/opportunities/add-external"
          prefetch={false}
          className="workspace-action"
        >
          Add external application
        </Link>
      </DashboardHeading>

      <StatGroup label="Application tracker stats">
        <StatCard
          href="/dashboard/student/applications?view=all"
          helper="Including drafts and submissions"
          label="Total applications"
          value={totalCount.toString()}
        />
        <StatCard
          href="/dashboard/student/applications?view=active"
          helper="In progress or accepted"
          label="Active"
          value={activeCount.toString()}
        />
        <StatCard
          href="/dashboard/student/applications?view=history"
          helper="Withdrawn or rejected"
          label="History"
          value={historyCount.toString()}
        />
      </StatGroup>

      <section className="workspace-panel">
        <form className="workspace-filters">
          <label className="text-sm font-medium text-foreground">
            View
            <select
              className="workspace-field mt-2"
              defaultValue={view}
              name="view"
            >
              <option value="active">Active</option>
              <option value="history">History</option>
              <option value="all">All</option>
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Status
            <select
              className="workspace-field mt-2"
              defaultValue={status}
              name="status"
            >
              <option value="">Any status</option>
              {statusOptions.map((option) => (
                <option key={option} value={option}>
                  {formatStatus(option)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-3">
            <button className="workspace-action" type="submit">
              Apply filters
            </button>
            <Link
              prefetch={false}
              className="workspace-secondary"
              href="/dashboard/student/applications"
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      <StudentApplicationList
        applications={applicationsWithThreads}
        hasAnyApplications={totalCount > 0}
      />
    </div>
  );
}
