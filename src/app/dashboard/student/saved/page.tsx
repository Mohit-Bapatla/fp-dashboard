import { StudentShortlist } from "@/components/opportunities/student-shortlist";
import { getPageParam } from "@/lib/pagination";
import { evaluateOpportunityEligibility } from "@/lib/matching/opportunity-eligibility";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getStudentSavedPage } from "@/lib/student/saved-page";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

export default async function StudentSavedPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(user.studentProfile);
  const {
    items: saved,
    page,
    totalPages,
    totalCount,
    alerts,
  } = await getStudentSavedPage(
    profile?.id ?? null,
    getPageParam((await searchParams).page),
  );
  const now = new Date();
  return (
    <StudentShortlist
      now={now}
      pagination={{ page, totalPages, totalCount, alerts }}
      hasProfile={Boolean(profile)}
      entries={saved.map(({ opportunity, followReopening }) => ({
        opportunity,
        followReopening,
        eligibility: evaluateOpportunityEligibility({
          opportunity,
          student: profile,
          now,
        }),
      }))}
    />
  );
}
