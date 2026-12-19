"use client";

import type { AppRole } from "@/lib/auth/roles";
import {
  Header,
  Footer,
  ViewerRole,
  Home,
  Programs,
  Students,
  Partners,
  Chapters,
  Support,
  About,
  Impact,
  FAQ,
  Contact,
  Seminar,
} from "./views";

const pages = {
  Home,
  Programs,
  Students,
  Partners,
  Chapters,
  Support,
  About,
  Impact,
  FAQ,
  Contact,
  Seminar,
};

export function Portal({
  page,
  role,
  year,
}: {
  page: keyof typeof pages;
  role: AppRole | null;
  year: number;
}) {
  const Content = pages[page];
  return (
    <ViewerRole.Provider value={role}>
      <link rel="stylesheet" href="/campus.css" />
      <div id="site" className="fp-portal min-h-svh bg-page text-foreground">
        <a className="sr-only focus:not-sr-only" href="#main-content">
          Skip to content
        </a>
        <Header role={role} />
        <main id="main-content">
          <Content />
        </main>
        <Footer year={year} />
      </div>
    </ViewerRole.Provider>
  );
}
