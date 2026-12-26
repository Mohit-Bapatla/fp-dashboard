import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ViewerProvider } from "@/components/campus/viewer";
import { Students } from "@/components/campus/students";
import { Impact } from "@/components/campus/impact";
import { Support } from "@/components/campus/support";
import { Partners } from "@/components/campus/partners";
import { Sponsors } from "@/components/campus/sponsors";
import { metadata } from "@/app/(marketing)/sponsors/page";
import { roleDashboardPaths, appRoles } from "@/lib/auth/roles";
import { siteConfig, seminar } from "@/lib/site-config";
import { getRevenue } from "@/lib/revenue-config";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

describe("public stories", () => {
  it.each(appRoles)("preserves the dashboard path for %s", (role) => {
    const markup = renderToStaticMarkup(
      <ViewerProvider role={role}>
        <Students />
      </ViewerProvider>,
    );
    expect(markup).toContain(`href="${roleDashboardPaths[role]}"`);
    expect(markup.includes('href="/dashboard/student/discover"')).toBe(
      role === "STUDENT",
    );
    expect(markup).not.toContain("/sign-up");
  });

  it("keeps browsing and filtered routes open before student sign-up", () => {
    const markup = renderToStaticMarkup(
      <ViewerProvider role={null}>
        <Students />
      </ViewerProvider>,
    );
    for (const type of [
      "RESEARCH",
      "SHADOWING",
      "VOLUNTEERING",
      "INTERNSHIP",
    ]) {
      expect(markup).toContain(`href="/opportunities?type=${type}"`);
    }
    expect(markup).toContain('href="/opportunities"');
    expect(markup).toContain(
      'href="/sign-up?redirect_url=%2Fdashboard%2Fstudent%2Fonboarding"',
    );
    expect(markup).toContain('href="/dashboard/student/discover"');
  });

  it("keeps claim, workspace and sign-in destinations separate from outreach", () => {
    const markup = renderToStaticMarkup(<Partners />);
    for (const target of [
      "#claim",
      "/partner-onboarding",
      "/sign-up?redirect_url=%2Fpartner-onboarding",
      "/sign-in?redirect_url=%2Fdashboard%2Fpartner",
      siteConfig.contact.partnerships.href,
      siteConfig.mailto.partnerships,
    ]) {
      expect(markup).toContain(`href="${target}"`);
    }
    expect(markup).toContain('id="claim"');
  });

  it("makes sponsorship reachable through normal links, with a dedicated canonical URL", () => {
    for (const Page of [Support, Impact, Partners]) {
      expect(renderToStaticMarkup(<Page />)).toContain('href="/sponsors"');
    }
    const markup = renderToStaticMarkup(<Sponsors />);
    expect(markup).toContain(siteConfig.contact.fundraising.href);
    expect(markup).toContain(siteConfig.fiscalSponsor.relationship);
    expect(markup).toContain(seminar.date);
    expect(markup).toContain("approved budget");
    expect(markup).not.toContain("progressbar");
    expect(metadata.alternates?.canonical).toBe("/sponsors");
    expect(metadata.openGraph?.url).toBe("/sponsors");
  });

  it("uses the supplied finance close and never substitutes facilitated wages", () => {
    const close = getRevenue(
      JSON.stringify({
        totalCents: 1460307,
        verifiedOn: "2026-12-19",
        goalCents: 5000000,
        deadline: "2027-08-31",
      }),
      new Date("2026-12-25T17:00:00Z"),
    );
    const html = renderToStaticMarkup(<Support revenue={close} />);
    expect(html).toContain("$14,603.07");
    expect(html).toContain("December 19, 2026");
    expect(html).not.toMatch(/\$17,360\.68|\$500K/);
    const report = renderToStaticMarkup(<Impact />);
    expect(report).toContain("November 2026");
    expect(report).toContain(
      "FP did not raise these funds or pay interns directly.",
    );
    expect(report).not.toContain("July 20, 2026");
    expect(report).not.toContain("Total revenue");
  });
});
