import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, CircleHelp } from "lucide-react";
import { BrandMark } from "@/components/shared/brand-mark";
import { ModelImage } from "@/components/campus/model-image";
import styles from "./account-page.module.css";

export function AccountPage({
  signup = false,
  children,
}: {
  signup?: boolean;
  children: ReactNode;
}) {
  const art = signup ? "junction" : "induction";
  const width = signup ? 1430 : 890;
  return (
    <main className={styles.page} id="auth-main">
      <header className={styles.header}>
        <BrandMark />
        <Link href="/" className={styles.back}>
          <ArrowLeft size={17} aria-hidden />
          Back to campus
        </Link>
      </header>
      <section className={styles.scene} aria-label="Future Physicians">
        <div className={styles.intro}>
          <div className={styles.headline}>
            {signup ? (
              <>
                Your first step <em>into healthcare.</em>
              </>
            ) : (
              <>
                Back to <em>campus.</em>
              </>
            )}
          </div>
          <p>
            {signup
              ? "Find a place to volunteer, join a research team or shadow a clinician."
              : "Pick up where you left off with your saved opportunities and applications."}
          </p>
        </div>
        <ModelImage
          src={`/model/atelier/${art}.webp`}
          srcSet={`/model/atelier/${art}-sm.webp ${signup ? 740 : 500}w, /model/atelier/${art}.webp ${width}w`}
          sizes="(max-width: 859px) 0px, (max-width: 1450px) 44vw, 640px"
          width={width}
          height={signup ? 667 : 593}
          alt=""
          loading="lazy"
          fetchPriority="high"
        />
      </section>
      <section
        className={styles.account}
        aria-label={signup ? "Create your account" : "Sign in"}
      >
        <div className={styles.form}>
          <div className={signup ? styles.signupSlot : styles.signinSlot}>
            {children}
          </div>
          {signup && (
            <p className={styles.age}>
              Student profiles are for ages 13 and up. You’ll confirm your
              eligibility when you set up your profile.
            </p>
          )}
        </div>
      </section>
      <footer className={styles.help}>
        <Link href="/contact#general-support">
          <CircleHelp size={17} aria-hidden />
          Get help with your account
        </Link>
      </footer>
    </main>
  );
}
