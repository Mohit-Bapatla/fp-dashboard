import "../studio.css";
import { ArtworkRecovery } from "@/components/shared/artwork-recovery";
import { PublisherGraph } from "@/components/marketing/json-ld";
import type { ReactNode } from "react";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { PublicMetrics } from "@/components/marketing/public-metrics";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { ViewerProvider } from "@/components/campus/viewer";
import "@/components/marketing/navigation.css";
import "@/components/campus/editorial.css";
import "@/components/campus/scenes.css";

export default async function MarketingLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { role } = await getMarketingViewer();
  return (
    <div id="site" className="fp-portal min-h-svh bg-page text-foreground">
      <a
        className="fixed left-4 top-3 z-[100] -translate-y-20 rounded-lg bg-brand-navy px-4 py-2 font-semibold text-white focus:translate-y-0"
        href="#main-content"
      >
        Skip to content
      </a>
      <link
        rel="preload"
        href="/model/fonts/newsreader-italic.woff2"
        as="font"
        type="font/woff2"
        crossOrigin="anonymous"
      />
      <PublisherGraph />
      <MarketingHeader />
      <main id="main-content" tabIndex={-1}>
        <ViewerProvider role={role}>{children}</ViewerProvider>
      </main>
      <MarketingFooter />
      <ArtworkRecovery />
      {process.env.VERCEL_ENV === "production" && <PublicMetrics />}
    </div>
  );
}
