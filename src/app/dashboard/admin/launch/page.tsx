import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import {
  CheckCircle2,
  DatabaseZap,
  FileUp,
  LifeBuoy,
  Rocket,
} from "lucide-react";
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
        eyebrow="Internal launch"
        title="Launch Readiness"
        description="Use this page as the admin control point for internal beta launch, deployment verification, access checks, and the gradual move away from spreadsheets and forms."
      />

      <section className="grid gap-4 lg:grid-cols-3">
        <LaunchLink
          description="Import sanitized students, partners, and opportunities before beta onboarding."
          href="/dashboard/admin/data-imports"
          icon={FileUp}
          title="CSV imports"
        />
        <LaunchLink
          description="Review missing, stale, duplicate, and incomplete records before inviting users."
          href="/dashboard/admin/data-quality"
          icon={DatabaseZap}
          title="Data quality"
        />
        <LaunchLink
          description="Send issues through the authenticated support page with role, URL, steps, and screenshots."
          href="/dashboard/support"
          icon={LifeBuoy}
          title="Support"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <ChecklistCard title="Internal launch checklist">
          {launchChecklist}
        </ChecklistCard>
        <ChecklistCard title="Replace old workflow checklist">
          {replacementChecklist}
        </ChecklistCard>
      </section>

      <section className="workspace-panel">
        <h2 className="workspace-title">Launch documentation</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Keep the operational rollout anchored in written checklists. Repo docs
          live in `docs/internal-launch.md`, `docs/student-beta.md`,
          `docs/partner-beta.md`, and `docs/workflow-migration.md`.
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

function ChecklistCard({
  children,
  title,
}: {
  children: string[];
  title: string;
}) {
  return (
    <article className="workspace-panel">
      <h2 className="workspace-title">{title}</h2>
      <ul className="mt-5 space-y-3">
        {children.map((item) => (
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
    </article>
  );
}

function LaunchLink({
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

function DocLink({ href, label }: { href: string; label: string }) {
  return (
    <Link className="workspace-secondary" href={href}>
      {label}
    </Link>
  );
}
