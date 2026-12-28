import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import {
  canAccessDashboardPath,
  getDashboardPathForRole,
} from "@/lib/auth/roles";
import { siteConfig } from "@/lib/site-config";

import { safeInternalPath, safeRequestOrigin } from "@/lib/security/safe-url";

export type AccountQuery = Promise<{ redirect_url?: string | string[] }>;

// A deep link should survive switching forms. Without one, each form owns
// its default so returning students do not get sent through onboarding again.
export async function accountRedirect(searchParams: AccountQuery) {
  const [query, { role }] = await Promise.all([
    searchParams,
    getMarketingViewer(),
  ]);
  const requested = Array.isArray(query.redirect_url)
    ? query.redirect_url[0]
    : query.redirect_url;
  if (role && !requested) redirect(getDashboardPathForRole(role));

  const requestHeaders = await headers();
  const origin = safeRequestOrigin(
    requestHeaders.get("x-forwarded-host") || requestHeaders.get("host"),
    requestHeaders.get("x-forwarded-proto"),
  );
  const safe = safeInternalPath(requested, "", [origin]);
  const path = new URL(safe, siteConfig.url).pathname;
  const destination = /^\/sign-(?:in|up)(?:\/|$)/.test(path) ? "" : safe;

  // An account may have just signed in on another tab. Preserve an allowed
  // workspace deep link, while still respecting each route's own guards.
  if (role) {
    if (
      destination &&
      (path === "/partner-onboarding" || canAccessDashboardPath(role, path))
    ) {
      redirect(destination);
    }
    redirect(getDashboardPathForRole(role));
  }

  return {
    destination,
    query: destination
      ? `?redirect_url=${encodeURIComponent(destination)}`
      : "",
  };
}
