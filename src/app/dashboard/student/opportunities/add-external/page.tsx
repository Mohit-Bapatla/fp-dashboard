import { LockKeyhole } from "lucide-react";
import Link from "next/link";

import { DetailBackLink } from "@/components/opportunities/opportunity-detail";
import { ExternalOpportunityForm } from "@/components/student/external-opportunity-form";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

export default async function AddExternalOpportunityPage() {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(user.studentProfile);
  const directory = "/dashboard/student/opportunities";

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <DetailBackLink
        back={{ href: directory, label: "Back to opportunities" }}
      />
      <header>
        <p className="fp-overline mb-3 flex items-center gap-2">
          <LockKeyhole size={16} aria-hidden="true" />
          Private application
        </p>
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">
          Add an opportunity you found
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Track a program outside the FP directory. Your application plan stays
          private, and the listing won’t appear in other students’ searches.
        </p>
      </header>
      {!profile ? (
        <section className="workspace-panel space-y-4">
          <h2 className="workspace-title">Complete your profile to continue</h2>
          <p className="text-sm text-muted-foreground">
            Your profile connects private opportunities to your application
            tracker.
          </p>
          <Link
            href={`/dashboard/student/onboarding?returnTo=${encodeURIComponent(directory + "/add-external")}`}
            className="workspace-action"
          >
            Complete profile
          </Link>
        </section>
      ) : (
        <section className="border-t border-border pt-6">
          <ExternalOpportunityForm />
        </section>
      )}
    </div>
  );
}
