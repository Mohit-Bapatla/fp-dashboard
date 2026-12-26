import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { ArrowRight, FileClock, UserRound } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { StudentPlacementRequestList } from "@/components/placement-requests/student-placement-request-list";
import { prisma } from "@/lib/db/prisma";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

export default async function StudentPlacementRequestsPage() {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(user.studentProfile);

  if (!profile) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <DashboardHeading title="Placement Requests" />
        <div className="space-y-4">
          <EmptyState
            description="Complete student onboarding before asking the placement team to research personalized opportunities."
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

  const [requests, activeCount, closedCount] = await Promise.all([
    prisma.placementRequest.findMany({
      where: {
        studentProfileId: profile.id,
      },
      orderBy: [
        {
          updatedAt: "desc",
        },
      ],
      select: {
        id: true,
        availability: true,
        createdAt: true,
        description: true,
        locationPreference: true,
        priority: true,
        remotePreference: true,
        requestedOpportunityTypes: true,
        requestedSpecialties: true,
        status: true,
        title: true,
        updatedAt: true,
        urgency: true,
      },
    }),
    prisma.placementRequest.count({
      where: {
        studentProfileId: profile.id,
        status: {
          notIn: ["PLACED", "CLOSED"],
        },
      },
    }),
    prisma.placementRequest.count({
      where: {
        studentProfileId: profile.id,
        status: {
          in: ["PLACED", "CLOSED"],
        },
      },
    }),
  ]);
  const feedbackByRequestId = new Map(
    (
      await prisma.feedback.findMany({
        where: {
          authorId: user.id,
          entityId: {
            in: requests.map((request) => request.id),
          },
          entityType: "PLACEMENT_REQUEST",
          feedbackType: "STUDENT_PLACEMENT_REQUEST",
        },
        select: {
          entityId: true,
          notes: true,
          rating: true,
        },
      })
    ).map((feedback) => [feedback.entityId, feedback]),
  );
  const requestsWithFeedback = requests.map((request) => ({
    ...request,
    feedback: feedbackByRequestId.get(request.id) ?? null,
  }));

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Personalized support"
        title="Placement Requests"
        description="Ask the Future Physicians team to help research opportunities when the board does not have the right fit."
      >
        <Link
          prefetch={false}
          className="workspace-action"
          href="/dashboard/student/placement-requests/new"
        >
          New request
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </DashboardHeading>

      <StatGroup>
        <StatCard
          helper="All placement requests you have submitted."
          label="Total requests"
          value={requests.length.toString()}
        />
        <StatCard
          helper="Requests still being researched or coordinated."
          label="Active"
          value={activeCount.toString()}
        />
        <StatCard
          helper="Requests that resulted in placement or were closed."
          label="Completed"
          value={closedCount.toString()}
        />
      </StatGroup>

      <StudentPlacementRequestList requests={requestsWithFeedback} />

      <section className="workspace-panel">
        <FileClock aria-hidden="true" className="h-5 w-5 text-primary" />
        <h2 className="mt-4 text-base font-semibold text-foreground">
          Resume recommended
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Placement requests can be submitted without a resume, but uploading
          one helps staff share stronger context with potential partners.
        </p>
        <Link
          prefetch={false}
          className="workspace-secondary mt-5"
          href="/dashboard/student/profile#resume"
        >
          Manage resume
        </Link>
      </section>
    </div>
  );
}
