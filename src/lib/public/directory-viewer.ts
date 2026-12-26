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
          id: true,
        },
      },
    },
  });
  const profile = student?.studentProfile;
  if (!profile) return null;
  const canSave = Boolean(getCompletedStudentProfile(profile));
  return {
    profile,
    async savedFor(pageIds: readonly string[]) {
      if (!canSave) return undefined;
      const ids = [...new Set(pageIds)];
      if (!ids.length) return new Set<string>();
      if (ids.length > 100) throw new RangeError("Expected one directory page");
      const saved = await prisma.savedOpportunity.findMany({
        where: {
          studentProfileId: profile.id,
          dismissedAt: null,
          opportunityId: { in: ids },
        },
        select: { opportunityId: true },
        take: ids.length,
      });
      return new Set(saved.map(({ opportunityId }) => opportunityId));
    },
  };
}
