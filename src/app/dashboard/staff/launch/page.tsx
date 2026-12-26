import { Guide, GuideLink, GuideChecklist } from "@/components/dashboard/guide";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { LifeBuoy, MailCheck, Workflow } from "lucide-react";
import Link from "next/link";

import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

const quickStart = [
  "Review placement requests and assign active requests to staff owners.",
  "Move partner outreach into contacts, organizations, and outreach tasks.",
  "Run automations manually before trusting scheduled production checks.",
  "Use notifications and audit logs to confirm workflow changes are visible.",
  "Send launch issues through support with URL, role, steps, and expected behavior.",
];

export default async function StaffLaunchPage() {
  await assertPlacementQueueAccess();

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="Internal Operations Quick Start"
        description="Coordinate placement requests and outreach with the rest of the team."
      />

      <Guide
        checklist={
          <GuideChecklist title="Staff launch checklist">
            {quickStart}
          </GuideChecklist>
        }
      >
        <GuideLink
          description="Triage student requests, assign owners, and update operational status."
          href="/dashboard/staff/placement-requests"
          icon={Workflow}
          title="Placement queue"
        />
        <GuideLink
          description="Track contacts, partner follow-ups, notes, and outreach tasks."
          href="/dashboard/staff/outreach"
          icon={MailCheck}
          title="Outreach CRM"
        />
        <GuideLink
          description="Report launch blockers with role, URL, steps, and expected result."
          href="/dashboard/support"
          icon={LifeBuoy}
          title="Support"
        />
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            prefetch={false}
            className="workspace-secondary"
            href="/dashboard/staff/automations"
          >
            Automations
          </Link>
        </div>
      </Guide>
    </div>
  );
}
