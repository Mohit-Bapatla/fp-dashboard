"use server";
import { auth } from "@clerk/nextjs/server";
import { getRoleFromSessionClaims } from "@/lib/auth/roles";
import { getStudentAccountTransitionBlockReason } from "@/lib/auth/account-transition";
import { prisma } from "@/lib/db/prisma";
import { getPagination } from "@/lib/pagination";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
import {
  readWorkspaceOptions,
  workspaceViewer,
  type WorkspaceOptionQuery,
} from "@/lib/student/workspace-options";

// Use a read-only server action for private search terms and option labels.
// Never include resume names or private listings in the address bar.
export async function findWorkspaceOptions(
  viewer: string,
  input: WorkspaceOptionQuery,
) {
  if (
    !input ||
    (input.kind !== "application" && input.kind !== "resume") ||
    typeof input.search !== "string" ||
    input.search.length > 120 ||
    input.search.includes("\0") ||
    getPagination(input.page).page !== input.page ||
    typeof viewer !== "string"
  )
    return null;
  try {
    const { userId, sessionClaims } = await auth();
    if (!userId || getRoleFromSessionClaims(sessionClaims) !== "STUDENT")
      return null;
    const user = await prisma.user.findUnique({
      where: { clerkUserId: userId },
      select: {
        role: true,
        partnerMemberships: { take: 1, select: { id: true } },
        studentProfile: {
          select: {
            id: true,
            gradeYear: true,
            city: true,
            state: true,
            country: true,
            interestedSpecialties: true,
            opportunityTypes: true,
            school: true,
            availability: true,
            careerGoals: true,
          },
        },
      },
    });
    if (
      !user ||
      getStudentAccountTransitionBlockReason({
        databaseRole: user.role,
        hasPartnerMembership: user.partnerMemberships.length > 0,
      })
    )
      return null;
    const profile = getCompletedStudentProfile(user.studentProfile);
    if (!profile || workspaceViewer(userId, profile.id) !== viewer) return null;
    return await readWorkspaceOptions(profile.id, input);
  } catch {
    return null;
  }
}
