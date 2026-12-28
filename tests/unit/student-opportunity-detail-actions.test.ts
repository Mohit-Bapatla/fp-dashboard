import {
  createElement,
  type AnchorHTMLAttributes,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    children: ReactNode;
    prefetch?: boolean;
    href: string;
  }) => {
    delete props.prefetch;
    return createElement("a", { href, ...props }, children);
  },
}));
vi.mock("@/app/dashboard/student/saved/actions", () => ({
  saveOpportunity: vi.fn(),
  setFollowReopening: vi.fn(),
  unsaveOpportunity: vi.fn(),
}));
vi.mock("@/app/dashboard/student/applications/workspace-actions", () => ({
  startApplicationWorkspace: vi.fn(),
}));
vi.mock(
  "@/app/dashboard/student/opportunities/[opportunityId]/correction-actions",
  () => ({ reportIncorrectOpportunity: vi.fn() }),
);

import { FollowOpportunity } from "@/components/student/student-opportunity-actions";
import {
  getStudentOpportunityOnboardingHref,
  StudentOpportunityPrimaryActions,
} from "@/components/student/student-opportunity-detail";

describe("private trackers and future application cycles", () => {
  it("preserves the existing tracker destination and labels it as private", () => {
    const html = renderToStaticMarkup(
      createElement(StudentOpportunityPrimaryActions, {
        applyState: {
          kind: "workspace",
          applicationId: "draft",
          submissionAllowed: true,
        },
        isSaved: false,
        privateTracking: true,
        canSave: false,
        opportunityId: "local",
      }),
    );
    expect(html).toContain("Open private tracker");
    expect(html).toContain('href="/dashboard/student/applications/draft"');
    expect(html).not.toContain("Continue application");
  });
  it.each([
    [true, false, false, "Watch future openings"],
    [true, false, true, "Stop watching future openings"],
    [false, true, false, "Follow for opening alert"],
    [false, false, false, "Follow for reopening"],
  ] as const)(
    "names opening alerts for each availability state %s %s %s",
    (openNow, awaitingOpening, following, label) => {
      const html = renderToStaticMarkup(
        createElement(FollowOpportunity, {
          id: "local",
          openNow,
          awaitingOpening,
          following,
        }),
      );
      expect(html).toContain(label);
      expect(html).toContain(
        'name="followReopening" value="' + String(!following) + '"',
      );
    },
  );
});
describe("student opportunity profile-required actions", () => {
  it("encodes the intended dashboard destination for onboarding", () => {
    expect(
      getStudentOpportunityOnboardingHref(
        "/dashboard/student/opportunities/opp-1/apply?source=public",
      ),
    ).toBe(
      "/dashboard/student/onboarding?returnTo=%2Fdashboard%2Fstudent%2Fopportunities%2Fopp-1%2Fapply%3Fsource%3Dpublic",
    );
  });

  it("replaces no-op mutation forms with return-preserving onboarding links", () => {
    const markup = renderToStaticMarkup(
      createElement(StudentOpportunityPrimaryActions, {
        applyState: { kind: "needsProfile" },
        canSave: true,
        isSaved: false,
        opportunityId: "opp-1",
      }),
    );

    expect(markup).not.toContain("<form");
    expect(markup).toContain("Complete profile to prepare");
    expect(markup).toContain("Complete profile to save");
    expect(markup).toContain(
      "/dashboard/student/onboarding?returnTo=%2Fdashboard%2Fstudent%2Fopportunities%2Fopp-1%2Fapply",
    );
    expect(markup).toContain(
      "/dashboard/student/onboarding?returnTo=%2Fdashboard%2Fstudent%2Fopportunities%2Fopp-1",
    );
  });

  it("preserves the originating card for both onboarding paths", () => {
    const markup = renderToStaticMarkup(
      createElement(StudentOpportunityPrimaryActions, {
        applyState: { kind: "needsProfile" },
        canSave: true,
        isSaved: false,
        opportunityId: "opp-1",
        returnParams: new URLSearchParams("from=discover&card=opp-1"),
      }),
    );
    for (const suffix of ["", "/apply"]) {
      const target = `/dashboard/student/opportunities/opp-1${suffix}?from=discover&card=opp-1`;
      expect(markup).toContain(
        `/dashboard/student/onboarding?returnTo=${encodeURIComponent(target)}`,
      );
    }
  });

  it("does not render save controls for a private student opportunity", () => {
    const markup = renderToStaticMarkup(
      createElement(StudentOpportunityPrimaryActions, {
        applyState: { kind: "canPrepare", submissionAllowed: true },
        canSave: false,
        isSaved: false,
        opportunityId: "opp-private",
      }),
    );

    expect(markup).not.toContain("Save");
    expect(markup).toContain("Start application");
  });
});
