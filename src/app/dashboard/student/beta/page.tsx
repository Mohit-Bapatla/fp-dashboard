import { Guide, GuideLink, GuideChecklist } from "@/components/dashboard/guide";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { BellRing, ClipboardCheck, FileClock, LifeBuoy } from "lucide-react";

import { assertStudentAccess } from "@/lib/student/authorization";

const studentChecklist = [
  {
    text: "Complete your student profile.",
    href: "/dashboard/student/profile",
  },
  {
    text: "Upload a resume and check how FP read it.",
    href: "/dashboard/student/profile#resume",
  },
  {
    text: "Search and filter published opportunities.",
    href: "/dashboard/student/opportunities",
  },
  {
    text: "Review saved opportunities before applying.",
    href: "/dashboard/student/saved",
  },
  {
    text: "Request help finding a placement.",
    href: "/dashboard/student/placement-requests/new",
  },
  {
    text: "Check notifications for updates.",
    href: "/dashboard/notifications",
  },
  {
    text: "Track your applications and share feedback.",
    href: "/dashboard/student/applications",
  },
];

export default async function StudentBetaPage() {
  await assertStudentAccess();

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="Beta Guide"
        description="During the beta, keep your information private and report any problems. Ask Future Physicians staff for final placement guidance."
      />

      <Guide
        checklist={
          <GuideChecklist title="Get started">
            {studentChecklist}
          </GuideChecklist>
        }
      >
        <GuideLink
          description="Update school, goals, interests, location, availability, and resume."
          href="/dashboard/student/profile"
          icon={ClipboardCheck}
          title="Profile readiness"
        />
        <GuideLink
          description="Find published opportunities, apply, and track application statuses."
          href="/dashboard/student/opportunities"
          icon={FileClock}
          title="Opportunities"
        />
        <GuideLink
          description="Tell the team about a problem or ask for help."
          href="/dashboard/support"
          icon={LifeBuoy}
          title="Support"
        />
      </Guide>

      <section className="border-t border-border pt-5">
        <BellRing aria-hidden="true" className="h-5 w-5 text-primary" />
        <h2 className="mt-4 workspace-title">Beta feedback</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Use the feedback forms on your applications and placement requests
          when feedback is tied to a record. Use support for bugs, confusing
          screens, or access issues.
        </p>
      </section>
    </div>
  );
}
