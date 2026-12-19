import * as Sentry from "@sentry/nextjs";

import { dataCollection } from "./src/lib/monitoring/collection";
import { redactSentryEvent } from "./src/lib/monitoring/redaction";

Sentry.init({
  dsn: process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: Boolean(
    process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN,
  ),
  environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV,
  release: process.env.VERCEL_GIT_COMMIT_SHA,
  dataCollection,
  tracesSampleRate: 0,
  beforeSend: redactSentryEvent,
});
