import { getApplicationTaskProgress } from "@/lib/student/application-tasks";
import { countRows } from "@/components/dashboard/overview";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { UserRound } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/dashboard/empty-state";
import { TrackerFilters } from "@/components/student/application-tracker";
import { StudentApplicationList } from "@/components/student/student-application-list";
import { getRecordCommentLookup } from "@/lib/comments/record-comments";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
import { prisma } from "@/lib/db/prisma";
import {
  activeStatuses,
  getApplicationFilters,
  historyStatuses,
} from "./filters";

type StudentApplicationsPageProps = {
  searchParams: Promise<{
    status?: string | string[];
    view?: string | string[];
  }>;
};

export default async function StudentApplicationsPage({
  searchParams,
}: StudentApplicationsPageProps) {
  const { userId } = await assertStudentAccess();
  const { status, view, statusScope } = getApplicationFilters(
    await searchParams,
  );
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
  const commentsFor = await getRecordCommentLookup("APPLICATION", applications);
  const applicationsWithThreads = applications.map((application) => ({
    ...application,
    progress: getApplicationTaskProgress(
      application.tasks,
      application.completionPercent,
    ),
    feedback: feedbackByApplicationId.get(application.id) ?? null,
    commentThread: commentsFor(application.id),
  }));

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="Applications"
        description="Track your preparation, interviews and decisions. History includes withdrawn and rejected applications."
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

      <TrackerFilters
        view={view}
        status={status}
        totals={{ all: totalCount, active: activeCount, history: historyCount }}
      />

      <StudentApplicationList
        applications={applicationsWithThreads}
        hasAnyApplications={totalCount > 0}
      />
    </div>
  );
}
