import { StudentShortlist } from "@/components/opportunities/student-shortlist";
import { prisma } from "@/lib/db/prisma";
import { evaluateOpportunityEligibility } from "@/lib/matching/opportunity-eligibility";
import { assertStudentAccess } from "@/lib/student/authorization";
import { directorySelect } from "@/lib/student/opportunity-directory";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
import { savedDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";

export default async function StudentSavedPage() {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(user.studentProfile);
  const saved = profile
    ? await prisma.savedOpportunity.findMany({
        where: {
          studentProfileId: profile.id,
          dismissedAt: null,
          opportunity: savedDirectoryOpportunityWhere(),
        },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: {
          followReopening: true,
          opportunity: {
            select: {
              ...directorySelect,
              status: true,
              verificationStatus: true,
              lastVerifiedAt: true,
            },
          },
        },
      })
    : [];
  const now = new Date();
  return (
    <StudentShortlist
      now={now}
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
