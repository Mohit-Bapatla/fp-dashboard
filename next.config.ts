import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

import {
  privateDashboardHeaders,
  securityHeaders,
} from "./src/lib/security/headers";

const pdfRuntimeFiles = [
  "./node_modules/@napi-rs/canvas/**/*",
  "./node_modules/@napi-rs/canvas-linux-x64-gnu/**/*",
  "./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs",
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    return [
      {
        headers: [
          ...securityHeaders,
          ...(process.env.VERCEL_ENV === "preview"
            ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
            : []),
        ],
        source: "/(.*)",
      },
      {
        source: "/model/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      {
        headers: [...privateDashboardHeaders],
        source: "/dashboard/:path*",
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/grants-sponsors",
        destination: "/support#grants",
        permanent: true,
      },
      {
        source: "/get-connected",
        destination: "/students",
        permanent: true,
      },
      {
        source: "/start-chapter",
        destination: "/chapters",
        permanent: true,
      },
      {
        source: "/how-it-works",
        destination: "/#how-it-works",
        permanent: true,
      },
      {
        source: "/donate",
        destination: "/support#donate",
        permanent: true,
      },
    ];
  },
  outputFileTracingIncludes: {
    "/dashboard/student": pdfRuntimeFiles,
    "/dashboard/student/profile": pdfRuntimeFiles,
  },
  serverExternalPackages: ["pdf-parse", "@sentry/server-runtime-injection"],
};

export default process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN
  ? withSentryConfig(nextConfig, { silent: true, telemetry: false })
  : nextConfig;
