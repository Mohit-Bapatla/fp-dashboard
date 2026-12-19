"use client";

import { AlertCircle, RotateCw } from "lucide-react";
import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

export default function PublicOpportunitiesError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto flex min-h-[55vh] max-w-2xl flex-col items-center justify-center px-5 py-16 text-center">
      <AlertCircle aria-hidden="true" className="size-9 text-warning" />
      <h1 className="mt-5 font-display text-4xl tracking-tight sm:text-5xl">
        Opportunities are temporarily unavailable.
      </h1>
      <p className="mt-4 max-w-lg text-pretty leading-relaxed text-muted-foreground">
        Please check back shortly. You can try again, contact the support team,
        or return to the homepage.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button className="fp-button" onClick={reset} type="button">
          <RotateCw size={16} aria-hidden="true" />
          Try again
        </button>
        <Link
          className="fp-button fp-button-secondary"
          href={siteConfig.contact.generalSupport.href}
        >
          Contact support
        </Link>
        <Link className="fp-button fp-button-secondary" href="/">
          Return home
        </Link>
      </div>
    </section>
  );
}
