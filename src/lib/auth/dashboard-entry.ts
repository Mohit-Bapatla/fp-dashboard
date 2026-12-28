import { type AppRole, getDashboardPathForRole } from "@/lib/auth/roles";
import { safeInternalPath } from "@/lib/security/safe-url";
import { siteConfig } from "@/lib/site-config";

type DashboardEntryIntent = "student" | "partner";

type DashboardEntryAction = {
  href: string;
  label: string;
  linkType: "internal";
  prefetch?: false;
};

export function getDashboardEntryAction({
  intent = "student",
  returnTo,
  role,
}: {
  intent?: DashboardEntryIntent;
  returnTo?: string;
  role: AppRole | null;
}): DashboardEntryAction {
  if (role) {
    const label =
      role === "PARTNER"
        ? "Open Partner Dashboard"
        : role === "ADMIN" || role === "SUPER_ADMIN"
          ? "Open Admin"
          : role === "STAFF"
            ? "Open Staff Dashboard"
            : "Open Dashboard";

    return {
      href: getDashboardPathForRole(role),
      label,
      linkType: "internal",
    };
  }

  if (intent === "partner") {
    return {
      href: siteConfig.contact.partnerships.href,
      label: "Contact Our Outreach Team",
      linkType: "internal",
    };
  }

  const destination = safeInternalPath(
    returnTo,
    "/dashboard/student/onboarding",
  );
  return {
    href: `/sign-up?redirect_url=${encodeURIComponent(destination)}`,
    label: "Create Free Profile",
    linkType: "internal",
    prefetch: false,
  };
}
