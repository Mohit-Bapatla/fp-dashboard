import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  LifeBuoy,
  Medal,
} from "lucide-react";
import Link from "next/link";

import { getCurrentPartnerContext } from "@/lib/partner/context";

const partnerChecklist = [
  "Review your linked organization profile and notify FP staff if anything is outdated.",
  "Post or update opportunities for student browsing and applications.",
  "Review applicants from your linked organization dashboard.",
  "Update application statuses so students and staff have current information.",
  "Record interviews and service hours for accepted students.",
  "Share applicant quality and review-usefulness feedback from applicant workflows.",
];

export default async function PartnerBetaPage() {
  await getCurrentPartnerContext();

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Partner beta"
        title="Partner Beta Guide"
        description="Connect your account and learn how to publish listings, review applicants and record hours."
      />

      <section className="grid gap-4 lg:grid-cols-3">
        <BetaLink
          description="Check your organization details or ask for help connecting your account."
          href="/dashboard/partner/organization"
          icon={Building2}
          title="Organization setup"
        />
        <BetaLink
          description="Review applicants, statuses, summaries, interviews, and feedback."
          href="/dashboard/partner/applicants"
          icon={ClipboardCheck}
          title="Applicant review"
        />
        <BetaLink
          description="Report beta blockers with role, URL, steps, and expected behavior."
          href="/dashboard/support"
          icon={LifeBuoy}
          title="Support"
        />
      </section>

      <section className="workspace-panel">
        <h2 className="workspace-title">Partner onboarding checklist</h2>
        <ul className="mt-5 space-y-3">
          {partnerChecklist.map((item) => (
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
      </section>

      <section className="workspace-panel">
        <Medal aria-hidden="true" className="h-5 w-5 text-primary" />
        <h2 className="mt-4 workspace-title">Success dashboard</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          The partner success page summarizes applicant pipeline, interviews,
          service hours, and candidate quality feedback for your linked
          organizations only.
        </p>
        <Link
          prefetch={false}
          className="workspace-secondary mt-5"
          href="/dashboard/partner/success"
        >
          Open success dashboard
        </Link>
      </section>
    </div>
  );
}

function BetaLink({
  description,
  href,
  icon: Icon,
  title,
}: {
  description: string;
  href: string;
  icon: typeof Building2;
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
