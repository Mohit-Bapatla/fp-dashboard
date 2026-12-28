import { Guide, GuideLink, GuideChecklist } from "@/components/dashboard/guide";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { Building2, ClipboardCheck, LifeBuoy, Medal } from "lucide-react";
import Link from "next/link";

import { getCurrentPartnerContext } from "@/lib/partner/context";

const partnerChecklist = [
  "Review your linked organization profile and notify FP staff if anything is outdated.",
  "Post or update opportunities for student browsing and applications.",
  "Review applicants from your linked organization dashboard.",
  "Update application statuses so students and staff have current information.",
  "Record interviews and service hours for accepted students.",
  "Share feedback on applicant fit and the usefulness of the review summary.",
];

export default async function PartnerBetaPage() {
  await getCurrentPartnerContext();

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="Partner Beta Guide"
        description="Connect your account and learn how to publish listings, review applicants and record hours."
      />

      <Guide
        checklist={
          <GuideChecklist title="Partner onboarding checklist">
            {partnerChecklist}
          </GuideChecklist>
        }
      >
        <GuideLink
          description="Check your organization details or ask for help connecting your account."
          href="/dashboard/partner/organization"
          icon={Building2}
          title="Organization setup"
        />
        <GuideLink
          description="Review applicants, statuses, summaries, interviews, and feedback."
          href="/dashboard/partner/applicants"
          icon={ClipboardCheck}
          title="Applicant review"
        />
        <GuideLink
          description="Report beta blockers with role, URL, steps, and expected behavior."
          href="/dashboard/support"
          icon={LifeBuoy}
          title="Support"
        />
      </Guide>

      <section className="border-t border-border pt-5">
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
