import { Guide, GuideLink, GuideChecklist } from "@/components/dashboard/guide";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { DatabaseZap, FileUp, LifeBuoy } from "lucide-react";
import Link from "next/link";

import { assertAdminAccess } from "@/lib/admin/authorization";

const launchChecklist = [
  "Environment variables configured in Vercel and local beta environments.",
  "PostgreSQL migrations applied and Prisma client generated.",
  "Clerk roles configured through publicMetadata.role.",
  "Supabase Storage resume bucket configured for private resume files.",
  "Optional Resend, Sentry, and OpenAI setup reviewed.",
  "Vercel deploy verified with protected dashboard routes.",
  "CRON_SECRET configured for scheduled operational workflows.",
];

const replacementChecklist = [
  "Student signup and profiles move into Clerk and student onboarding.",
  "Opportunities are created and moderated in the dashboard.",
  "Applications are reviewed from admin and partner workspaces.",
  "Placement requests are triaged from staff/admin queues.",
  "Outreach contacts and follow-ups move into the staff CRM.",
  "Partner applicant review happens in the partner dashboard.",
  "Analytics, data quality, and feedback are reviewed from admin pages.",
];

export default async function AdminLaunchPage() {
  await assertAdminAccess();

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="Launch Readiness"
        description="Review deployment, access and data quality before inviting beta users."
      />

      <Guide
        checklist={
          <>
            <GuideChecklist title="Internal launch checklist">
              {launchChecklist}
            </GuideChecklist>
            <GuideChecklist title="Workflow migration">
              {replacementChecklist}
            </GuideChecklist>
          </>
        }
      >
        <GuideLink
          description="Import sanitized students, partners, and opportunities before beta onboarding."
          href="/dashboard/admin/data-imports"
          icon={FileUp}
          title="CSV imports"
        />
        <GuideLink
          description="Review missing, stale, duplicate, and incomplete records before inviting users."
          href="/dashboard/admin/data-quality"
          icon={DatabaseZap}
          title="Data quality"
        />
        <GuideLink
          description="Send issues through the authenticated support page with role, URL, steps, and screenshots."
          href="/dashboard/support"
          icon={LifeBuoy}
          title="Support"
        />
      </Guide>

      <section className="border-t border-border pt-5">
        <h2 className="workspace-title">Launch documentation</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          The repository includes <code>docs/internal-launch.md</code>,{" "}
          <code>docs/student-beta.md</code>, <code>docs/partner-beta.md</code>{" "}
          and <code>docs/workflow-migration.md</code>.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <DocLink href="/dashboard/admin/data-imports" label="Data imports" />
          <DocLink href="/dashboard/admin/data-quality" label="Data quality" />
          <DocLink href="/dashboard/admin/analytics" label="Analytics" />
          <DocLink href="/dashboard/support" label="Support" />
        </div>
      </section>
    </div>
  );
}

function DocLink({ href, label }: { href: string; label: string }) {
  return (
    <Link className="workspace-secondary" href={href}>
      {label}
    </Link>
  );
}
