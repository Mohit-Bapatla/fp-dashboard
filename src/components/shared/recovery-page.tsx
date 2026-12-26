import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { BrandMark } from "./brand-mark";
import s from "./recovery-page.module.css";

export function RecoveryPage({ retry }: { retry?: () => void }) {
  return (
    <main className={"fp-studio " + s.page}>
      <div className={s.frame}>
        <header className={s.header}>
          <BrandMark />
          <Link href="/contact#general-support" prefetch={false}>
            Get help
          </Link>
        </header>
        <div className={s.split}>
          <div className={s.scene} aria-hidden>
            <svg focusable="false" viewBox="0 0 600 550" fill="none">
              <path d="M290 72 3 28v147l287-92Z" fill="#ffd68b" />
              <path d="M290 72 3 65v59l287-41Z" fill="#fff6c8" />
              <path
                d="M80 245q18-2 24 10 6-16 20-15m-27 29q10 0 16 8 4-10 13-11m290-125q14-5 22 10 5-12 18-12"
                stroke="#506d59"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <Image
              src="/model/beacon.webp"
              alt=""
              unoptimized
              width={566}
              height={548}
              loading="eager"
            />
          </div>
          <section
            role={retry ? "alert" : undefined}
            aria-labelledby="recovery-title"
            aria-describedby="recovery-message"
          >
            <p className="fp-overline">
              {retry ? "Page error" : "404 · Not found"}
            </p>
            <h1 id="recovery-title">
              {retry ? (
                <>
                  This page <em>couldn’t load.</em>
                </>
              ) : (
                <>
                  We can’t find <em>this page.</em>
                </>
              )}
            </h1>
            <p id="recovery-message" className={s.copy}>
              {retry
                ? "Try again. If the problem continues, contact Future Physicians for help."
                : "The link may be incorrect, private or no longer published. Check the address or search the opportunity directory."}
            </p>
            {retry ? (
              <button type="button" onClick={retry} className="fp-button">
                <RotateCcw aria-hidden size={17} /> Try again
              </button>
            ) : (
              <form
                action="/opportunities"
                method="get"
                role="search"
                aria-label="Opportunities"
                className={s.search}
              >
                <label className="sr-only" htmlFor="find-opportunity">
                  Search opportunities
                </label>
                <input
                  id="find-opportunity"
                  placeholder="Search opportunities"
                  type="search"
                  name="q"
                  maxLength={120}
                />
                <button className="fp-button" type="submit">
                  <span>Search</span>
                  <ArrowRight aria-hidden size={18} />
                </button>
              </form>
            )}
            <div className={s.links}>
              <Link href="/" prefetch={false}>
                <ArrowLeft aria-hidden size={17} /> Go home
              </Link>
              {!retry && (
                <Link href="/dashboard" prefetch={false}>
                  Dashboard <ArrowRight size={17} aria-hidden />
                </Link>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
