import { createHash } from "node:crypto";
import { resolveRuntimeDatabaseUrl } from "../src/lib/db/runtime-database-config";

resolveRuntimeDatabaseUrl(
  process.env,
  "postgresql://USER:PASSWORD@localhost:5432/fp_dashboard?schema=public",
);

if (process.env.VERCEL_ENV === "preview") {
  const publicKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? "";
  if (
    !publicKey.startsWith("pk_test_") ||
    !process.env.CLERK_SECRET_KEY?.startsWith("sk_test_") ||
    createHash("sha256").update(publicKey).digest("hex") !==
      "8e74d0accd63c62b943feee8cdb894c3b367ff92a7fdc00bfea3fed05c4f43a1"
  ) {
    throw new Error(
      "Preview must use the verified Clerk development instance.",
    );
  }
  if (
    process.env.EMAIL_NOTIFICATIONS_ENABLED !== "false" ||
    process.env.RESEND_API_KEY ||
    process.env.CRON_SECRET ||
    process.env.DISCOVER_APPROVED_SOURCES
  ) {
    throw new Error(
      "Preview requires disabled delivery and scheduled integrations.",
    );
  }
  console.log(
    "Checked FP staging database, test authentication and disabled delivery.",
  );
}
console.log("Runtime database configuration is valid for this environment.");
