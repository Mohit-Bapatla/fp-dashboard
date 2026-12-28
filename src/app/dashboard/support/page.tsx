import { Guide, GuideChecklist } from "@/components/dashboard/guide";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { auth } from "@clerk/nextjs/server";
import { ClipboardList, Mail, MessageSquareText } from "lucide-react";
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
        title="Support and feedback"
        description="Get help with your account, report a problem or tell us how a recent application went."
      />

      <Guide
        checklist={
          <>
            <GuideChecklist title="Include these details">
              {reportDetails}
            </GuideChecklist>
            <p className="mt-5 text-sm leading-6">
              Email{" "}
              <a
                aria-label={`Email Future Physicians support at ${SUPPORT_EMAIL}`}
                className="font-semibold text-primary underline underline-offset-4"
                href={SUPPORT_MAILTO}
              >
                {SUPPORT_EMAIL}
              </a>{" "}
              with these details.
            </p>
          </>
        }
      >
        <SupportCard
          description="Find feedback on an application or placement request."
          href={getFeedbackHref(role)}
          icon={MessageSquareText}
          title="Feedback"
          actionLabel="View feedback"
        />
        <SupportCard
          actionLabel={DASHBOARD_SUPPORT_ACTION.label}
          description="Before contacting the team, hide private details in screenshots. Leave out passwords and medical information."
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
      </Guide>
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
