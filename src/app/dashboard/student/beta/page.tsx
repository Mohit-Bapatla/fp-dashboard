import { Guide, GuideLink, GuideChecklist } from "@/components/dashboard/guide";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { BellRing, ClipboardCheck, FileClock, LifeBuoy } from "lucide-react";

import { assertStudentAccess } from "@/lib/student/authorization";

const studentChecklist = [
  "Complete your student profile so opportunities can be matched to your goals.",
  "Upload a resume and check how the dashboard read it before applying.",
  "Search and filter published opportunities.",
  "Apply to opportunities that match your interests and availability.",
  "Submit a placement request when the board does not have the right fit.",
  "Check notifications for application, interview, onboarding, and event updates.",
  "Share feedback from application and placement request pages.",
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
          <GuideChecklist title="Student onboarding checklist">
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
