"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { sanitizePublicMetric } from "@/lib/monitoring/public-metrics";

function beforeSend<T extends { url: string; route?: string }>(event: T) {
  return sanitizePublicMetric(event, window.location.origin);
}

export function PublicMetrics() {
  return (
    <>
      <Analytics beforeSend={beforeSend} />
      <SpeedInsights beforeSend={beforeSend} />
    </>
  );
}
