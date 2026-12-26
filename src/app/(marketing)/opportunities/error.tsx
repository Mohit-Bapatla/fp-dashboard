"use client";

import { RotateCw } from "lucide-react";
import Link from "next/link";
import { DirectoryRecovery } from "@/components/opportunities/directory-recovery";

export default function PublicOpportunitiesError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <DirectoryRecovery
      title="Opportunities are temporarily unavailable."
      actions={
        <>
          <button className="fp-button" onClick={reset} type="button">
            <RotateCw size={16} aria-hidden /> Try again
          </button>
          <Link href="/">Return home</Link>
        </>
      }
    >
      We couldn’t load this page. Please check back shortly. You can also try
      again with the same search and filters.
    </DirectoryRecovery>
  );
}
