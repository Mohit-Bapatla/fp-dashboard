import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import {
  CheckCircle2,
  LifeBuoy,
  MailCheck,
  Rocket,
  Workflow,
} from "lucide-react";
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
        eyebrow="Staff launch"
        title="Internal Operations Quick Start"
        description="Use this guide to coordinate the first internal launch without reverting to manual memory or scattered spreadsheets."
      />

      <section className="grid gap-4 lg:grid-cols-3">
        <LaunchCard
          description="Triage student requests, assign owners, and update operational status."
          href="/dashboard/staff/placement-requests"
          icon={Workflow}
          title="Placement queue"
        />
        <LaunchCard
          description="Track contacts, partner follow-ups, notes, and outreach tasks."
          href="/dashboard/staff/outreach"
          icon={MailCheck}
          title="Outreach CRM"
        />
        <LaunchCard
          description="Report launch blockers with role, URL, steps, and expected result."
          href="/dashboard/support"
          icon={LifeBuoy}
          title="Support"
        />
      </section>

      <section className="workspace-panel">
        <h2 className="workspace-title">Staff launch checklist</h2>
        <ul className="mt-5 space-y-3">
          {quickStart.map((item) => (
            <li
              className="flex gap-3 text-sm leading-6 text-muted-foreground"
              key={item}
            >
              <CheckCircle2
                aria-hidden="true"
                className="mt-1 h-4 w-4 shrink-0 text-primary"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            prefetch={false}
            className="workspace-secondary"
            href="/dashboard/staff/automations"
          >
            Automations
          </Link>
          <Link
            prefetch={false}
            className="workspace-secondary"
            href="/dashboard/support"
          >
            Support
          </Link>
        </div>
      </section>
    </div>
  );
}

function LaunchCard({
  description,
  href,
  icon: Icon,
  title,
}: {
  description: string;
  href: string;
  icon: typeof Rocket;
  title: string;
}) {
  return (
    <article className="workspace-panel">
      <Icon aria-hidden="true" className="h-5 w-5 text-primary" />
      <h2 className="mt-4 text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {description}
      </p>
      <Link className="workspace-secondary mt-5" href={href}>
        Open
      </Link>
    </article>
  );
}
