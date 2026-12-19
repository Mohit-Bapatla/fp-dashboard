import { ArrowRight, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { DashboardHeading } from "./dashboard-heading";
import styles from "./overview.module.css";

export function StudentWelcome({ hasProfile }: { hasProfile: boolean }) {
  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Student planner"
        title="What needs your attention"
      />
      <section className={styles.welcome}>
        <div>
          <h2>
            {hasProfile
              ? "Finish your profile"
              : "Where would you like to start?"}
          </h2>
          <p>
            Tell us about your school, interests and goals. We’ll use them to
            suggest opportunities and help you plan each application.
          </p>
          <div className={styles.welcomeActions}>
            <Link
              className="workspace-action"
              href="/dashboard/student/onboarding"
              prefetch={false}
            >
              {hasProfile ? "Continue onboarding" : "Start onboarding"}
              <ArrowRight size={16} aria-hidden />
            </Link>
            <Link
              className="workspace-secondary"
              href="/dashboard/student/opportunities"
              prefetch={false}
            >
              Browse opportunities
            </Link>
          </div>
        </div>
        <Image
          src="/model/guide/atlas-sm.webp"
          alt=""
          width={730}
          height={270}
          unoptimized
        />
      </section>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Already applying elsewhere? Once your profile is ready, you can track an
        external application here too.
      </p>
    </div>
  );
}

export function PartnerWelcome() {
  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Organization workspace"
        title="Partner Dashboard"
      />
      <section className={styles.welcome}>
        <div>
          <h2>Organization not connected</h2>
          <p>
            A Future Physicians administrator needs to link your account to your
            organization. Once connected, you can prepare listings and review
            applicants here.
          </p>
          <div className={styles.welcomeActions}>
            <Link
              className="workspace-action"
              href="/dashboard/support"
              prefetch={false}
            >
              <MessageCircle size={16} aria-hidden /> Get help connecting
            </Link>
            <Link
              className="workspace-secondary"
              href="/dashboard/partner/beta"
              prefetch={false}
            >
              Read the partner guide
            </Link>
          </div>
        </div>
        <Image
          src="/model/atelier/review-table-sm.webp"
          alt=""
          width={500}
          height={333}
          unoptimized
        />
      </section>
    </div>
  );
}
