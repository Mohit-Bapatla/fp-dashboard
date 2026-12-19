import { dataCollection } from "./collection";
import { redactSentryEvent } from "./redaction";

// Keep the monitoring bundle off the critical path, and off deployments
// without a public DSN. Error boundaries share the same initialization.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
const sdk = dsn
  ? import("@sentry/nextjs")
      .then((sentry) => {
        sentry.init({
          dsn,
          environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV,
          release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
          dataCollection,
          tracesSampleRate: 0,
          beforeSend: redactSentryEvent,
        });
        return sentry;
      })
      .catch(() => undefined)
  : undefined;

export function onRouterTransitionStart(
  ...args: Parameters<
    typeof import("@sentry/nextjs").captureRouterTransitionStart
  >
) {
  void sdk?.then((sentry) => sentry?.captureRouterTransitionStart(...args));
}

export function reportBrowserError(error: Error) {
  void sdk?.then((sentry) => sentry?.captureException(error));
}
