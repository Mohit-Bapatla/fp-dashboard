import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ModelImage } from "@/components/campus/model-image";
import { BrandMark } from "@/components/shared/brand-mark";
import s from "./partner-setup.module.css";

export function PartnerSetup({
  mode,
  children,
}: {
  mode: "create" | "resume" | "blocked" | "loading";
  children: ReactNode;
}) {
  return (
    <main className={"fp-studio " + s.page} id="auth-main">
      <div className={s.boundary}>
        <header className={s.header}>
          <BrandMark />
          <Link href="/partners">
            <ArrowLeft aria-hidden size={16} />
            <span className="sm:hidden">Partners</span>
            <span className="hidden sm:inline">Partner information</span>
          </Link>
        </header>
        <div className={s.spread}>
          <div className={s.intro}>
            <p className="fp-overline">Program partners</p>
            <h1>
              {mode === "resume" ? (
                "Open your partner workspace"
              ) : mode === "create" ? (
                <>
                  <span className={s.createLabel}>
                    Set up your <em>workspace.</em>
                  </span>
                  <span className={s.outcomeLabel}>Organization access</span>
                </>
              ) : (
                "Organization access"
              )}
            </h1>
            {mode === "create" && (
              <>
                <p className={s.summary}>
                  Draft opportunities privately and send them to Future
                  Physicians for review.
                </p>
                <ol className={s.steps}>
                  <li>Choose a new or existing organization.</li>
                  <li>
                    Add your details to create a workspace or request access.
                  </li>
                </ol>
              </>
            )}
            <ModelImage
              alt=""
              src="/model/garden/welcome.webp"
              srcSet="/model/garden/welcome-sm.webp 500w, /model/garden/welcome.webp 940w"
              sizes="(max-width:959px) 0px, 440px"
              loading="lazy"
              width={940}
              height={470}
            />
          </div>
          <div className={s.paper}>{children}</div>
        </div>
      </div>
    </main>
  );
}
