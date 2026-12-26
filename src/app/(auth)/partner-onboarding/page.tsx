import { auth, currentUser } from "@clerk/nextjs/server";
import { ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PartnerOnboardingForm } from "@/components/partner/partner-onboarding-form";
import { PartnerSetup } from "@/components/auth/partner-setup";
import { getVerifiedClerkEmailAddress } from "@/lib/auth/clerk-email";
import { getAppRole, getRoleFromSessionClaims } from "@/lib/auth/roles";
import { prisma } from "@/lib/db/prisma";
import {
  getPartnerOnboardingBlockReason,
  initialPartnerOnboardingActionState,
  partnerOnboardingBlockMessage,
  PARTNER_ONBOARDING_PATH,
} from "@/lib/partner/onboarding";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Partner onboarding",
  robots: { follow: false, index: false },
};

export default async function PartnerOnboardingPage() {
  const { redirectToSignIn, sessionClaims, userId } = await auth();

  if (!userId) {
    return redirectToSignIn({ returnBackUrl: PARTNER_ONBOARDING_PATH });
  }

  const [clerkUser, account] = await Promise.all([
    currentUser(),
    prisma.user.findUnique({
      where: { clerkUserId: userId },
      select: {
        partnerMemberships: { select: { id: true }, take: 1 },
        role: true,
        studentProfile: { select: { id: true } },
      },
    }),
  ]);
  const sessionRole = getRoleFromSessionClaims(sessionClaims);
  const clerkRole = getAppRole(clerkUser?.publicMetadata.role);
  const hasPartnerMembership = Boolean(account?.partnerMemberships.length);

  if (sessionRole === "PARTNER") {
    redirect("/dashboard/partner");
  }

  if (
    sessionRole === "STAFF" ||
    sessionRole === "ADMIN" ||
    sessionRole === "SUPER_ADMIN"
  ) {
    redirect("/dashboard");
  }

  const contactEmail = getVerifiedClerkEmailAddress(clerkUser);
  const blockReason = getPartnerOnboardingBlockReason({
    clerkRole,
    databaseRole: account?.role ?? null,
    hasPartnerMembership,
    hasStudentProfile: Boolean(account?.studentProfile),
    sessionRole,
  });
  const canRefreshCompletedPartner =
    blockReason === "EXISTING_PARTNER_ACCOUNT" &&
    clerkRole === "PARTNER" &&
    account?.role === "PARTNER" &&
    hasPartnerMembership;

  return (
    <PartnerSetup
      mode={
        canRefreshCompletedPartner
          ? "resume"
          : blockReason
            ? "blocked"
            : "create"
      }
    >
      {canRefreshCompletedPartner && contactEmail ? (
        <PartnerOnboardingForm
          contactEmail={contactEmail}
          initialState={{
            ...initialPartnerOnboardingActionState,
            status: "complete",
          }}
        />
      ) : blockReason ? (
        <section className="border-l-4 border-amber-700 bg-amber-50 p-5 sm:p-7">
          <div className="flex items-start gap-4">
            <div className="mt-1 shrink-0 text-amber-800">
              <ShieldAlert aria-hidden="true" className="size-5" />
            </div>
            <div>
              <h2 className="font-display text-3xl leading-tight tracking-tight text-amber-950">
                This account can’t create a workspace
              </h2>
              <p className="mt-2 text-sm leading-6 text-amber-900">
                {partnerOnboardingBlockMessage(blockReason)}
              </p>
              <a
                className="mt-5 inline-flex font-semibold text-amber-950 underline underline-offset-4"
                href={`mailto:${siteConfig.emails.support}`}
              >
                {siteConfig.emails.support}
              </a>
            </div>
          </div>
        </section>
      ) : contactEmail ? (
        <PartnerOnboardingForm
          contactEmail={contactEmail}
          initialState={initialPartnerOnboardingActionState}
        />
      ) : (
        <section className="border-l-4 border-amber-700 bg-amber-50 p-6 leading-7 text-amber-950">
          Add and verify an email address in Clerk before creating an
          organization workspace. Contact{" "}
          <a
            className="font-semibold underline underline-offset-4"
            href={`mailto:${siteConfig.emails.support}`}
          >
            {siteConfig.emails.support}
          </a>{" "}
          if you need help.
        </section>
      )}
    </PartnerSetup>
  );
}
