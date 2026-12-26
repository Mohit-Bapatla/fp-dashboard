"use client";

import { reportBrowserError } from "@/lib/monitoring/client";
import Link from "next/link";
import { useEffect } from "react";

export default function ApplicationWorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportBrowserError(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center py-8">
      <section
        aria-labelledby="application-workspace-error-heading"
        className="workspace-panel w-full max-w-2xl bg-[var(--brand-apricot)] text-center sm:p-10"
        role="alert"
      >
        <p className="text-sm font-semibold text-[var(--brand-clay)]">
          Application workspace
        </p>
        <h1
          className="workspace-title mt-3 sm:text-3xl"
          id="application-workspace-error-heading"
        >
          We could not load this application
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
          Your saved application data has not been removed. Try again, or
          contact support if the problem continues.
        </p>
        {error.digest ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Support reference: {error.digest}
          </p>
        ) : null}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button className="workspace-action" onClick={reset} type="button">
            Try again
          </button>
          <Link className="workspace-secondary" href="/contact">
            Contact support
          </Link>
          <Link
            prefetch={false}
            className="workspace-secondary"
            href="/dashboard/student/applications"
          >
            Back to applications
          </Link>
        </div>
      </section>
    </div>
  );
}
