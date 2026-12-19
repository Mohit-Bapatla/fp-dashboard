import "server-only";

import type { MarketingViewer } from "@/lib/auth/marketing-viewer";
import { prisma } from "@/lib/db/prisma";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

// This is deliberately request-local. Only a match label and a saved boolean
// leave the server, never another visitor's profile or list of bookmarks.
export async function getDirectoryViewer(viewer: MarketingViewer) {
  if (!viewer.userId || viewer.role !== "STUDENT") return null;
  const student = await prisma.user.findUnique({
    where: { clerkUserId: viewer.userId },
    select: {
      studentProfile: {
        select: {
          ageYears: true,
          availability: true,
          careerGoals: true,
          certifications: true,
          city: true,
          country: true,
          gradeYear: true,
          interestedSpecialties: true,
          opportunityTypes: true,
          school: true,
          state: true,
          savedOpportunities: {
            where: { dismissedAt: null },
            select: { opportunityId: true },
          },
        },
      },
    },
  });
  const profile = student?.studentProfile;
  if (!profile) return null;
  return {
    profile,
    canSave: Boolean(getCompletedStudentProfile(profile)),
    saved: new Set(
      profile.savedOpportunities.map(({ opportunityId }) => opportunityId),
    ),
  };
}
