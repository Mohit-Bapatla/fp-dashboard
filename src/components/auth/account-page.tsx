import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CircleHelp } from "lucide-react";
import { BrandMark } from "@/components/shared/brand-mark";
import { ModelImage } from "@/components/campus/model-image";
import s from "./account-page.module.css";

function Study({ signup }: { signup: boolean }) {
  const art = signup ? "junction" : "induction";
  const width = signup ? 1430 : 890;
  return (
    <aside className={s.study} aria-label="Future Physicians">
      <div className={s.intro}>
        <p className={s.headline}>
          {signup ? (
            <>
              Your first step <em>into healthcare.</em>
            </>
          ) : (
            <>
              Pick up where <em>you left off.</em>
            </>
          )}
        </p>
        <p className={s.detail}>
          {signup
            ? "Find a place to volunteer, join a research team or shadow a clinician."
            : "Return to a saved opportunity, check an application or manage a program."}
        </p>
      </div>
      <div className={s.scene} aria-hidden>
        {signup && (
          <svg
            className={s.sky}
            viewBox="0 0 800 400"
            preserveAspectRatio="none"
            fill="none"
            focusable="false"
          >
            <path
              d="M0 184c190-54 293 125 516 15 92-46 219-65 284-32v233H0Z"
              fill="#cedbb1"
            />
            <path
              d="M0 226c218-86 324-36 429 8s212-58 371-20v186H0Z"
              fill="#b3cb9d"
            />
            <path d="M0 286c222-74 393 89 800-14v128H0Z" fill="#e6ebcd" />
            <path
              d="M170 70q12-2 22 10 6-18 20-19m-56 34q9-2 14 7 4-11 14-12m452 14q14-3 23 11 5-14 18-17"
              stroke="#6b7751"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        )}
        <picture>
          <source
            media="(min-width: 56em)"
            srcSet={`/model/atelier/${art}-sm.webp ${signup ? 740 : 500}w, /model/atelier/${art}.webp ${width}w`}
            sizes="(max-width: 1450px) 42vw, 608px"
          />
          <ModelImage
            src={`/model/atelier/${art}-sm.webp`}
            width={width}
            height={signup ? 667 : 593}
            alt=""
            loading="lazy"
            fetchPriority="high"
          />
        </picture>
      </div>
    </aside>
  );
}

export function AccountPage({
  signup = false,
  children,
}: {
  signup?: boolean;
  children: ReactNode;
}) {
  const action = signup ? "Create your account" : "Sign in";
  return (
    <main
      className={`fp-studio ${s.page} ${signup ? s.morning : s.evening}`}
      id="auth-main"
    >
      <header className={s.header}>
        <BrandMark />
        <Link href="/contact#general-support" className={s.help}>
          <CircleHelp size={18} aria-hidden /> Account help
        </Link>
      </header>
      <Study signup={signup} />
      <section className={s.account} aria-label={action}>
        <div className={s.form}>
          <noscript>
            <p role="alert">
              Enable JavaScript to {action.toLowerCase()}. You can still browse
              the public directory.
            </p>
          </noscript>
          <div className={s.slot}>{children}</div>
          {signup && (
            <p className={s.age}>
              Student profiles are for ages 13 and up. You’ll confirm your
              eligibility when you set up your profile.
            </p>
          )}
        </div>
      </section>
      <footer className={s.browse}>
        <Link href="/opportunities">
          Browse without an account <ArrowRight size={17} aria-hidden />
        </Link>
      </footer>
    </main>
  );
}
