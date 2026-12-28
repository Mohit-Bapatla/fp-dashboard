import { PaginationControls } from "@/components/dashboard/pagination-controls";
import {
  readStudentApplicationPage,
  type StudentApplicationParams,
} from "@/lib/student/application-pages";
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
import {
  activeStatuses,
  getApplicationFilters,
  historyStatuses,
} from "./filters";

type StudentApplicationsPageProps = {
  searchParams: Promise<StudentApplicationParams>;
};

export default async function StudentApplicationsPage({
  searchParams,
}: StudentApplicationsPageProps) {
  const { userId } = await assertStudentAccess();
  const params = await searchParams;
  const { status, view, statusScope } = getApplicationFilters(params);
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

  const { applications, statuses, list } = await readStudentApplicationPage({
    studentProfileId: profile.id,
    userId: user.id,
    params,
    statusScope,
    now: new Date(),
  });
  const filters: Record<string, string> = {
    view,
    ...(status ? { status } : {}),
  };
  const totalCount = countRows(statuses);
  const activeCount = countRows(statuses, ...activeStatuses);
  const historyCount = countRows(statuses, ...historyStatuses);
  const commentsFor = await getRecordCommentLookup("APPLICATION", applications);
  const applicationsWithThreads = applications.map((application) => ({
    ...application,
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

      <section className="space-y-5" id="application-results">
        <StudentApplicationList
          filters={{
            ...filters,
            ...(list.page > 1 ? { page: String(list.page) } : {}),
          }}
          params={params}
          applications={applicationsWithThreads}
          hasAnyApplications={totalCount > 0}
        />
        <PaginationControls
          page={list.page}
          totalCount={list.totalCount}
          totalPages={list.totalPages}
          label="Application pages"
          pathname="/dashboard/student/applications"
          anchor="application-results"
          searchParams={filters}
        />
      </section>
    </div>
  );
}
