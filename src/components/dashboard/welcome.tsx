import { ArrowRight, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { DashboardHeading } from "./dashboard-heading";
import styles from "./overview.module.css";

export function StudentWelcome({ hasProfile }: { hasProfile: boolean }) {
  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title={
          <>
            <span className="mb-2 block font-sans text-sm font-bold tracking-normal text-[var(--brand-clay)]">
              What needs your attention?
            </span>
            {hasProfile ? (
              <>
                Finish <em>your profile</em>
              </>
            ) : (
              <>
                Find your <em>first opportunity</em>
              </>
            )}
          </>
        }
      />
      <section className={styles.welcome}>
        <div>
          <h2>Get suggestions for your goals</h2>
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
              {hasProfile ? "Continue my profile" : "Create my profile"}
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
