"use client";

import { reportBrowserError } from "@/lib/monitoring/client";
import Link from "next/link";
import { useEffect } from "react";

import { DASHBOARD_SUPPORT_ACTION } from "@/lib/support-contact";

export default function DashboardError({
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
    <div className="grid place-items-center py-12">
      <section
        aria-describedby="dashboard-error-description"
        aria-labelledby="dashboard-error-heading"
        className="workspace-panel w-full max-w-2xl bg-[var(--brand-apricot)] text-center sm:p-10"
        role="alert"
      >
        <p className="text-sm font-semibold text-[var(--brand-clay)]">
          Dashboard unavailable
        </p>
        <h1
          className="workspace-title mt-3 sm:text-3xl"
          id="dashboard-error-heading"
        >
          We could not load this view
        </h1>
        <p
          className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground"
          id="dashboard-error-description"
        >
          Try loading the dashboard again. If the problem continues, return to
          the public site and contact support.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button className="workspace-action" onClick={reset} type="button">
            Try again
          </button>
          <Link
            className="workspace-secondary"
            href={DASHBOARD_SUPPORT_ACTION.href}
          >
            {DASHBOARD_SUPPORT_ACTION.label}
          </Link>
          <Link className="workspace-secondary" href="/">
            Go to public site
          </Link>
        </div>
      </section>
    </div>
  );
}
