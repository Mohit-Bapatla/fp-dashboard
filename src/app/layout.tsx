import { ArtworkRecovery } from "@/components/shared/artwork-recovery";
import { DiscoverInsights } from "@/components/discover-insights";
import { connection } from "next/server";
import type { Metadata, Viewport } from "next";

import { siteConfig } from "@/lib/site-config";

import "./globals.css";
import "./studio.css";
// Next preloads the global error boundary. Keep its small, locally scoped
// stylesheet in the initial bundle so ordinary pages never leave it unused.
import "@/components/shared/recovery-page.module.css";

export const metadata: Metadata = {
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION
      ? { google: process.env.GOOGLE_SITE_VERIFICATION }
      : {}),
    ...(process.env.BING_SITE_VERIFICATION
      ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } }
      : {}),
  },
  metadataBase: new URL(siteConfig.url),
  title: {
    default: "Future Physicians | Healthcare opportunities, organized",
    template: "%s | Future Physicians",
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: {
    title: "Future Physicians | From classroom to clinic",
    description: siteConfig.description,
    siteName: siteConfig.name,
    type: "website",
    url: siteConfig.url,
    images: [
      {
        url: "/og.png",
        width: 1731,
        height: 909,
        alt: "Future Physicians — From classroom to clinic",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Future Physicians | From classroom to clinic",
    description: siteConfig.description,
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffefd5",
  initialScale: 1,
  viewportFit: "cover",
  width: "device-width",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Use request-time rendering so Next can nonce its scripts under our CSP.
  await connection();

  return (
    <html lang="en" className="h-full antialiased">
      <head>
        {["newsreader-text", "manrope-medium", "manrope-bold"].map((font) => (
          <link
            key={font}
            rel="preload"
            as="font"
            type="font/woff2"
            href={`/model/fonts/${font}.woff2`}
            crossOrigin="anonymous"
          />
        ))}
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <DiscoverInsights />
        <ArtworkRecovery />
      </body>
    </html>
  );
}
