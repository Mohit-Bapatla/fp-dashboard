import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { ArrowRight, FileClock, UserRound } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { StudentPlacementRequestList } from "@/components/placement-requests/student-placement-request-list";
import { readStudentPlacementRequests } from "@/lib/student/activity-pages";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { buildPageHref } from "@/lib/pagination";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

export default async function StudentPlacementRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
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

  const { requests, activeCount, closedCount, pagination } =
    await readStudentPlacementRequests(
      profile.id,
      user.id,
      (await searchParams).page,
    );
  const pathname = "/dashboard/student/placement-requests";
  const redirectTo = buildPageHref({
    pathname,
    page: pagination.page,
    searchParams: {},
  });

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
          value={pagination.totalCount.toString()}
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

      <section className="space-y-4" id="request-results">
        <StudentPlacementRequestList
          requests={requests}
          redirectTo={redirectTo}
        />
        <PaginationControls
          page={pagination.page}
          totalCount={pagination.totalCount}
          totalPages={pagination.totalPages}
          pathname={pathname}
          label="Placement request pages"
          anchor="request-results"
          searchParams={{}}
        />
      </section>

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
