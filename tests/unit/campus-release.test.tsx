import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Portal } from "@/components/campus/portal";

describe("campus release", () => {
  it.each([
    "Home",
    "Students",
    "Partners",
    "Programs",
    "Chapters",
    "Support",
    "FAQ",
    "Contact",
    "About",
    "Impact",
    "Seminar",
  ] as const)("renders %s without simulated workflows", (page) => {
    const html = renderToStaticMarkup(
      <Portal page={page} year={2026} role={null} />,
    );
    expect(html).toContain("<h1");
    expect(html).not.toMatch(
      /student-demo|partner-demo|preview only|sample listing|Riverbend Lab|students\/tour|draft goal|fictional host/i,
    );
  });
  it("links to the protected student deck", () => {
    expect(
      renderToStaticMarkup(
        <Portal page="Students" year={2026} role="STUDENT" />,
      ),
    ).toContain('href="/dashboard/student/discover"');
  });
});
