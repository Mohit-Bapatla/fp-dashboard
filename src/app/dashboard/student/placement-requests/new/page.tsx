import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { ArrowLeft, UserRound } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/dashboard/empty-state";
import { StudentPlacementRequestForm } from "@/components/placement-requests/student-placement-request-form";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

export default async function NewStudentPlacementRequestPage() {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(user.studentProfile);

  if (!profile) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <DashboardHeading title="New Placement Request" />
        <div className="space-y-4">
          <EmptyState
            description="Complete student onboarding before submitting a personalized placement request."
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

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Placement request"
        title="New Placement Request"
        description="Share what you are looking for so staff can research personalized placement options."
      />

      <section className="workspace-panel">
        <StudentPlacementRequestForm />
      </section>

      <Link
        prefetch={false}
        className="workspace-secondary"
        href="/dashboard/student/placement-requests"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to placement requests
      </Link>
    </div>
  );
}
