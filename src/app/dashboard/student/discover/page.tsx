import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { toListing } from "@/components/campus/listing";
import { prisma } from "@/lib/db/prisma";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
import { getStudentNavItems } from "@/lib/student/navigation";
import { DiscoverDeck } from "./deck";

export default async function DiscoverPage() {
  const { userId } = await assertStudentAccess();
  const student = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(student.studentProfile);
  if (!profile) redirect("/dashboard/student/onboarding");
  const now = new Date();
  const [items, saved] = await Promise.all([
    prisma.opportunity.findMany({
      where: studentDirectoryOpportunityWhere(),
      orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
      select: {
        id: true,
        title: true,
        description: true,
        shortDescription: true,
        type: true,
        specialty: true,
        organization: { select: { name: true } },
        relationshipType: true,
        applicationMethod: true,
        officialSourceUrl: true,
        officialApplicationUrl: true,
        verificationStatus: true,
        lastVerifiedAt: true,
        availabilityStatus: true,
        opensAt: true,
        isRolling: true,
        location: true,
        remoteType: true,
        city: true,
        state: true,
        country: true,
        paidStatus: true,
        deadline: true,
        eligibilityRequirements: true,
        minimumAge: true,
        maximumAge: true,
        acceptedGradeLevels: true,
        applicationInstructions: true,
        status: true,
      },
    }),
    prisma.savedOpportunity.findMany({
      where: { studentProfileId: profile.id, dismissedAt: null },
      select: { opportunityId: true },
    }),
  ]);
  const rows = items.map((item) => toListing(item, "STUDENT"));
  const visible = new Set(items.map((item) => item.id));
  const initial = saved
    .map((item) => item.opportunityId)
    .filter((id) => visible.has(id));
  return (
    <DashboardShell
      role="student"
      navItems={getStudentNavItems("/dashboard/student/discover")}
    >
      <link rel="stylesheet" href="/campus.css" />
      <DiscoverDeck rows={rows} initial={initial} asOf={now.getTime()} />
    </DashboardShell>
  );
}
