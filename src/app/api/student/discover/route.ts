import { auth } from "@clerk/nextjs/server";
import { getRoleFromSessionClaims } from "@/lib/auth/roles";
import { getStudentAccountTransitionBlockReason } from "@/lib/auth/account-transition";
import { prisma } from "@/lib/db/prisma";
import { validCardId } from "@/lib/student/discover-cursor";
import {
  discoverDetail,
  discoverViewer,
  prepareDiscover,
} from "@/lib/student/discover-page";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

export const dynamic = "force-dynamic";

function reply(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      Vary: "Cookie, Authorization, X-Discover-Viewer",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(request: Request) {
  try {
    const { userId, sessionClaims } = await auth();
    if (!userId) return reply(null, 401);
    if (getRoleFromSessionClaims(sessionClaims) !== "STUDENT")
      return reply(null, 403);

    // The full page is responsible for Clerk sync and onboarding. A prefetch
    // is strictly read-only and cannot provision users or claim a staged import.
    const user = await prisma.user.findUnique({
      where: { clerkUserId: userId },
      select: {
        role: true,
        partnerMemberships: { take: 1, select: { id: true } },
        studentProfile: {
          select: {
            id: true,
            ageYears: true,
            gradeYear: true,
            city: true,
            state: true,
            country: true,
            certifications: true,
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
      return reply(null, 403);
    const profile = getCompletedStudentProfile(user.studentProfile);
    if (!profile) return reply(null, 403);
    if (
      request.headers.get("X-Discover-Viewer") !==
      discoverViewer(userId, profile.id)
    )
      return reply(null, 409);

    const params = new URL(request.url).searchParams;
    const mode = params.get("mode");
    const card = params.get("card");
    if (card !== null && !validCardId(card)) return reply(null, 400);
    if (mode === "detail") {
      if (!card) return reply(null, 400);
      const listing = await discoverDetail(profile, card);
      return listing ? reply(listing) : reply(null, 404);
    }
    if (mode !== "page" && mode !== "count" && mode !== "next")
      return reply(null, 400);
    const deck = await prepareDiscover(profile, params);
    if (mode === "count") return reply({ total: await deck.count() });
    if (mode === "page") return reply(await deck.page());
    const next = await deck.next(params.get("cursor"));
    return next ? reply(next) : reply(null, 400);
  } catch {
    return reply(null, 503);
  }
}
