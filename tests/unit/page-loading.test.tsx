import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Dashboard from "@/app/dashboard/loading";
import Listings from "@/app/dashboard/student/opportunities/loading";
import Tasks from "@/app/dashboard/student/tasks/loading";
import Workspace from "@/app/dashboard/student/applications/[applicationId]/loading";
import Saved from "@/app/dashboard/student/saved/loading";
import SignIn from "@/app/(auth)/sign-in/loading";
import SignUp from "@/app/(auth)/sign-up/loading";
import Setup from "@/app/(auth)/partner-onboarding/loading";

describe("Page loading boundaries", () => {
  it.each(
    Object.entries({
      Dashboard,
      Listings,
      Saved,
      Tasks,
      Workspace,
      SignIn,
      SignUp,
      Setup,
    }),
  )(
    "%s gives the waiting page a heading and an announced status",
    (_, Screen) => {
      const html = renderToStaticMarkup(<Screen />);
      expect(html.match(/<h1[ >]/g)).toHaveLength(1);
      expect(html.match(/role="status"/g)).toHaveLength(1);
      expect(html).toMatch(/loading|checking workspace/i);
    },
  );
  it.each([Listings, Saved])(
    "separates the announcement from decorative placeholders",
    (Screen) => {
      const html = renderToStaticMarkup(<Screen />);
      expect(html).toMatch(
        /<h1><span role="status">Loading (saved )?opportunities<\/span><\/h1><div aria-hidden="true"/,
      );
    },
  );
});
