import { auth, currentUser } from "@clerk/nextjs/server";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PartnerOnboardingForm } from "@/components/partner/partner-onboarding-form";
import { ModelImage } from "@/components/campus/model-image";
import { BrandMark } from "@/components/shared/brand-mark";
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
    <main
      id="auth-main"
      className="min-h-svh bg-[linear-gradient(160deg,var(--brand-apricot),var(--page)_60%,var(--muted))] px-[max(1rem,env(safe-area-inset-left))] pt-[calc(1rem+env(safe-area-inset-top))] pb-10 sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/20 pb-4">
          <BrandMark />
          <Link
            className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-primary underline-offset-4 hover:underline"
            href="/partners"
          >
            <ArrowLeft aria-hidden size={16} />
            <span className="sm:hidden">Partners</span>
            <span className="hidden sm:inline">Partner information</span>
          </Link>
        </div>
        <div className="grid items-start gap-6 py-8 lg:grid-cols-[.83fr_1.17fr] lg:gap-14 lg:py-12">
          <header className="lg:pt-12">
            <p className="fp-overline">Program partners</p>
            <h1 className="mt-3 font-display text-[clamp(2.55rem,4.4vw,4.35rem)] leading-[1.01] tracking-[-.045em]">
              {canRefreshCompletedPartner ? (
                "Open your partner workspace"
              ) : blockReason ? (
                "Organization access"
              ) : (
                <>
                  Set up your{" "}
                  <em className="font-[490] text-primary">workspace.</em>
                </>
              )}
            </h1>
            {!blockReason && (
              <p className="mt-4 max-w-[47ch] leading-7">
                Create a private workspace for your organization. You’ll be able
                to draft opportunities and send them to Future Physicians for
                review.
              </p>
            )}
            <ModelImage
              className="mt-7 hidden w-full lg:block"
              alt=""
              src="/model/garden/welcome.webp"
              srcSet="/model/garden/welcome-sm.webp 500w, /model/garden/welcome.webp 940w"
              sizes="(max-width:1023px) 0px, 440px"
              width={940}
              height={470}
            />
          </header>
          <div>
            {canRefreshCompletedPartner && contactEmail ? (
              <PartnerOnboardingForm
                contactEmail={contactEmail}
                initialState={{
                  ...initialPartnerOnboardingActionState,
                  status: "complete",
                }}
              />
            ) : blockReason ? (
              <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                    <ShieldAlert aria-hidden="true" className="size-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-amber-950">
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
              <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm leading-6 text-amber-950 shadow-sm">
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
          </div>
        </div>
      </div>
    </main>
  );
}
