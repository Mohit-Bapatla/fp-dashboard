import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ViewerProvider } from "@/components/campus/viewer";
import { vi } from "vitest";
import { Home } from "@/components/campus/home";
import { Contact } from "@/components/campus/contact";
import { Chapters } from "@/components/campus/chapters";
import { FAQ } from "@/components/campus/faq";
import { About } from "@/components/campus/about";
import { Students } from "@/components/campus/students";
import { Programs } from "@/components/campus/programs";
import { Support } from "@/components/campus/support";
import { Partners } from "@/components/campus/partners";
import { Impact } from "@/components/campus/impact";
import { Seminar } from "@/components/campus/seminar";
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
const routes = {
  Home,
  Contact,
  Chapters,
  FAQ,
  About,
  Students,
  Programs,
  Support,
  Partners,
  Impact,
  Seminar,
};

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
    const Content = routes[page];
    const html = renderToStaticMarkup(
      <ViewerProvider role={null}>
        <Content />
      </ViewerProvider>,
    );
    expect(html).toContain("<h1");
    expect(html).not.toMatch(
      /student-demo|partner-demo|preview only|sample listing|Riverbend Lab|students\/tour|draft goal|fictional host/i,
    );
  });
  it("links to the protected student deck", () => {
    expect(
      renderToStaticMarkup(
        <ViewerProvider role="STUDENT">
          <Students />
        </ViewerProvider>,
      ),
    ).toContain('href="/dashboard/student/discover"');
  });
});
