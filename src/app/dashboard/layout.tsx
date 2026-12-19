import "./workspace.css";
import { ClerkProvider, RedirectToTasks } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense, type ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  DashboardAccount,
  DashboardAccountLoading,
} from "@/components/dashboard/dashboard-top-nav";
import { dashboardRoleForPath } from "@/components/dashboard/role-config";
import { clerkAppearance } from "@/lib/auth/clerk-appearance";
import { clerkEmailCodeLocalization } from "@/lib/auth/clerk-email-code-localization";
import { getRoleFromSessionClaims } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [requestHeaders, { redirectToSignIn, sessionClaims, userId }] =
    await Promise.all([headers(), auth()]);
  if (!userId) return redirectToSignIn();
  const role = getRoleFromSessionClaims(sessionClaims);

  return (
    <ClerkProvider
      appearance={clerkAppearance}
      localization={clerkEmailCodeLocalization}
      nonce={requestHeaders.get("x-nonce") ?? undefined}
    >
      <RedirectToTasks />
      <DashboardShell
        sessionRole={role}
        account={
          <Suspense fallback={<DashboardAccountLoading />}>
            <DashboardAccount
              userId={userId}
              role={dashboardRoleForPath(role, "/dashboard")}
            />
          </Suspense>
        }
      >
        {children}
      </DashboardShell>
    </ClerkProvider>
  );
}
