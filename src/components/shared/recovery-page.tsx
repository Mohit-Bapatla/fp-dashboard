import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { BrandMark } from "./brand-mark";

export function RecoveryPage({ retry }: { retry?: () => void }) {
  return (
    <main className="flex min-h-svh flex-col items-center gap-7 bg-[linear-gradient(175deg,var(--brand-apricot),#fff7df_45%,#e4eedc)] px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-12 text-center">
      <BrandMark />
      <section
        className="my-auto max-w-2xl"
        role={retry ? "alert" : undefined}
        aria-labelledby="recovery-title"
        aria-describedby="recovery-message"
      >
        <Image
          src="/model/beacon.webp"
          alt=""
          unoptimized
          width={566}
          height={548}
          className="mx-auto mb-6 h-auto max-h-[min(28svh,16rem)] w-full object-contain drop-shadow-[0_12px_10px_#55380b24]"
        />
        <p className="fp-overline">
          {retry ? "Page error" : "404 · Not found"}
        </p>
        <h1
          className="mt-4 font-display text-[clamp(2.6rem,5.6vw,4.9rem)] leading-none tracking-[-.05em]"
          id="recovery-title"
        >
          {retry ? "Something went wrong." : "This page is not available."}
        </h1>
        <p
          id="recovery-message"
          className="mx-auto mt-4 max-w-[40ch] text-pretty leading-relaxed text-muted-foreground"
        >
          {retry
            ? "We couldn’t load this page. Try again or return to the campus homepage."
            : "The link may be incorrect, private, or no longer published."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {retry && (
            <button type="button" onClick={retry} className="fp-button">
              <RotateCcw aria-hidden size={17} /> Try again
            </button>
          )}
          <Link
            href="/"
            className={retry ? "fp-button fp-button-secondary" : "fp-button"}
          >
            <ArrowLeft aria-hidden size={17} /> Go home
          </Link>
          {!retry && (
            <Link
              href="/dashboard"
              prefetch={false}
              className="fp-button fp-button-secondary"
            >
              Dashboard
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
