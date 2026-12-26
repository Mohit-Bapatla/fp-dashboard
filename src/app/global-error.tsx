"use client";

import { reportBrowserError } from "@/lib/monitoring/client";
import { RecoveryPage } from "@/components/shared/recovery-page";
import "./globals.css";
import "./studio.css";
import { useEffect } from "react";

export default function GlobalError({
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
    <html lang="en">
      <body>
        <RecoveryPage retry={reset} />
      </body>
    </html>
  );
}
