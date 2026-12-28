"use client";

import { reportBrowserError } from "@/lib/monitoring/client";
import Link from "next/link";
import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { AccountPage } from "@/components/auth/account-page";

export default function AuthError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportBrowserError(error);
  }, [error]);

  const supportReference = error.digest?.slice(0, 8).toUpperCase();
  return (
    <AccountPage>
      <div aria-labelledby="auth-error-heading" role="alert">
        <p className="fp-overline">Account form unavailable</p>
        <h1
          className="mt-4 font-display text-4xl leading-tight tracking-tight"
          id="auth-error-heading"
        >
          We couldn’t load the secure account form.
        </h1>
        <p className="mt-4 leading-7 text-muted-foreground">
          Try again. If the problem continues,{" "}
          <Link
            className="font-bold text-primary underline underline-offset-4"
            href="/contact#general-support"
          >
            contact support
          </Link>
          {supportReference ? ` and include reference ${supportReference}` : ""}
          .
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <button className="fp-button" onClick={reset} type="button">
            <RotateCcw aria-hidden size={17} />
            Try again
          </button>
          <Link className="fp-button fp-button-secondary" href="/">
            Return to public site
          </Link>
        </div>
      </div>
    </AccountPage>
  );
}
