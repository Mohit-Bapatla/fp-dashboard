import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { auth } from "@clerk/nextjs/server";
import { ClipboardList, LifeBuoy, Mail, MessageSquareText } from "lucide-react";
import { SupportCard } from "./support-card";

import {
  dashboardRoleForPath,
  type DashboardRole,
} from "@/components/dashboard/role-config";
import { getRoleFromSessionClaims } from "@/lib/auth/roles";
import { syncCurrentUserFromClerk } from "@/lib/auth/user-sync";
import {
  DASHBOARD_SUPPORT_ACTION,
  SUPPORT_EMAIL,
  SUPPORT_MAILTO,
} from "@/lib/support-contact";

const reportDetails = [
  "Your role and the account email you used.",
  "The page URL where the issue happened.",
  "What you expected to happen.",
  "What actually happened.",
  "Steps to reproduce the issue.",
  "A screenshot with any private details covered.",
];

export default async function SupportPage() {
  const { redirectToSignIn, sessionClaims, userId } = await auth();

  if (!userId) {
    return redirectToSignIn();
  }

  const appRole = getRoleFromSessionClaims(sessionClaims);
  await syncCurrentUserFromClerk({
    clerkUserId: userId,
    role: appRole,
  });
  const role = dashboardRoleForPath(appRole, "/dashboard/support");

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Support"
        title="Bug Reports and Beta Feedback"
        description="Get help with your account, report a problem or tell us how a recent application went."
      />

      <section className="grid gap-4 lg:grid-cols-3">
        <SupportCard
          description="Find feedback on an application or placement request."
          href={getFeedbackHref(role)}
          icon={MessageSquareText}
          title="Feedback"
          actionLabel="View feedback"
        />
        <SupportCard
          actionLabel={DASHBOARD_SUPPORT_ACTION.label}
          description="Reach the Future Physicians team if you’re stuck."
          href={DASHBOARD_SUPPORT_ACTION.href}
          icon={Mail}
          title="Contact support"
        />
        <SupportCard
          description="See the setup checklist and guidance for your role."
          href={getGuideHref(role)}
          icon={ClipboardList}
          title="Guides"
          actionLabel="Read guide"
        />
      </section>

      <section className="workspace-panel">
        <LifeBuoy aria-hidden="true" className="h-5 w-5 text-primary" />
        <h2 className="mt-4 workspace-title">Include these details</h2>
        <ul className="mt-5 list-disc space-y-2 pl-5 marker:text-primary">
          {reportDetails.map((item) => (
            <li className="text-sm leading-6 text-muted-foreground" key={item}>
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm leading-6 text-muted-foreground">
          Need help with the FP Dashboard? Email{" "}
          <a
            aria-label={`Email Future Physicians support at ${SUPPORT_EMAIL}`}
            className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
            href={SUPPORT_MAILTO}
          >
            {SUPPORT_EMAIL}
          </a>{" "}
          and include the details above.
        </p>
      </section>
    </div>
  );
}

function getFeedbackHref(role: DashboardRole) {
  if (role === "admin") {
    return "/dashboard/admin/feedback";
  }

  if (role === "partner") {
    return "/dashboard/partner/applicants";
  }

  if (role === "staff") {
    return "/dashboard/staff/placement-requests";
  }

  return "/dashboard/student/applications";
}

function getGuideHref(role: DashboardRole) {
  if (role === "admin") {
    return "/dashboard/admin/launch";
  }

  if (role === "staff") {
    return "/dashboard/staff/launch";
  }

  if (role === "partner") {
    return "/dashboard/partner/beta";
  }

  return "/dashboard/student/beta";
}
