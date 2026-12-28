import { describe, expect, it } from "vitest";
import { getPublicOpportunityCardAction } from "@/components/opportunities/public-opportunity-card";
import { safeInternalPath } from "@/lib/security/safe-url";

import {
  ageLabel,
  deadlineLabel,
  educationLabel,
  requirementLabel,
} from "@/components/opportunities/opportunity-presentation";
import {
  directoryBackLink,
  directoryHref,
  directoryParams,
  directoryReturnParams,
  getDirectoryFilters,
  getDirectoryQuery,
  publicListingHref,
} from "@/lib/student/opportunity-filters";

const options = {
  locations: ["Austin, TX"],
  specialties: ["Neurology"],
  remoteTypes: ["In person"],
  paidStatuses: ["Unpaid"],
};

describe("opportunity directory navigation", () => {
  it("keeps shared listings clean and restores the actual directory page", () => {
    const path = "/opportunities/example";
    const empty = new URLSearchParams();
    expect(publicListingHref(path)).toBe(path);
    expect(publicListingHref(path, empty)).toBe(path + "?page=1");
    expect(empty.size).toBe(0);
    const filters = getDirectoryFilters(
      { q: "Child & family", sort: "deadline", redirect: "/contact" },
      options,
      "public",
    );
    const params = directoryParams(filters, 3, "public");
    const link = publicListingHref(path, params);
    expect(link).toBe(path + "?q=Child+%26+family&sort=deadline&page=3");
    const query = new URL(link, "https://example.org").searchParams;
    expect(
      directoryBackLink("public", Object.fromEntries(query), "example").href,
    ).toBe(
      "/opportunities?q=Child+%26+family&sort=deadline&page=3#listing-example",
    );
  });
  it("allows only current choices, trims search and drops default sorting", () => {
    const filters = getDirectoryFilters(
      {
        q: ["  Neuroscience  ", "ignored"],
        type: "RESEARCH",
        grade: "HS_12",
        location: "Austin, TX",
        specialty: "Unknown",
        remoteType: "unknown",
        sort: "best-fit",
        eligibility: "untrusted",
        page: "7",
      },
      options,
      "public",
    );
    expect(directoryParams(filters).toString()).toBe(
      "q=Neuroscience&type=RESEARCH&grade=HS_12&location=Austin%2C+TX",
    );
    expect(getDirectoryQuery(filters)).toMatchObject({
      q: "Neuroscience",
      type: "RESEARCH",
      grade: "HS_12",
      sort: "newest",
      remoteType: undefined,
      specialty: undefined,
    });
  });
  it("keeps page numbers only on page links and caps search length", () => {
    const filters = getDirectoryFilters(
      { q: "a".repeat(130), deadline: "rolling", page: "8" },
      options,
      "public",
    );
    expect(filters.q).toHaveLength(120);
    expect(directoryParams(filters).has("page")).toBe(false);
    expect(directoryParams(filters, 3).get("page")).toBe("3");
    expect(directoryHref("/opportunities", new URLSearchParams())).toBe(
      "/opportunities",
    );
  });
  it("distinguishes a relevance search from an explicit recent sort", () => {
    const filters = getDirectoryFilters({ q: "surgery" }, options, "student");
    expect(filters.sort).toBe("relevance");
    expect(directoryParams(filters).toString()).toBe("q=surgery");
    expect(directoryParams({ ...filters, sort: "recent" }).toString()).toBe(
      "q=surgery&sort=recent",
    );
    expect(
      getDirectoryFilters({ sort: "relevance" }, options, "student").sort,
    ).toBe("recent");
  });
  it("passes only directory choices through a signed-out save", () => {
    const params = directoryReturnParams({
      q: "clinic & lab",
      from: "saved",
      location: "Austin, TX",
      page: "2",
      returnTo: "//example.org",
      success: "1",
    });
    const action = getPublicOpportunityCardAction("opp", null, params);
    const url = new URL(action.href, "https://futurephysicians.org");
    expect(url.pathname).toBe("/sign-in");
    expect(safeInternalPath(url.searchParams.get("redirect_url"))).toBe(
      "/dashboard/student/opportunities/opp?q=clinic+%26+lab&location=Austin%2C+TX&page=2",
    );
  });

  it("retains student origin through application and onboarding without copying status flags", () => {
    const ctx = {
      q: "medicine",
      from: "discover",
      card: "opp",
      returnTo: "//example.org",
      external: "1",
      success: "1",
    };
    const params = directoryReturnParams(ctx, "student");
    expect(params.toString()).toBe("q=medicine&from=discover&card=opp");
    expect(
      directoryReturnParams({ ...ctx, from: "saved" }, "student").toString(),
    ).toBe("q=medicine&from=saved");
    expect(
      directoryReturnParams(
        { ...ctx, from: "//example.org" },
        "student",
      ).toString(),
    ).toBe("q=medicine");
  });

  it("does not invent a listing position for direct public visits", () => {
    for (const params of [{}, { from: "saved", returnTo: "//example.org" }]) {
      expect(directoryBackLink("public", params, "opp")).toEqual({
        href: "/opportunities",
        label: "Browse opportunities",
      });
    }
  });

  it("restores a known first or later directory page without losing its filters", () => {
    expect(directoryBackLink("public", { page: "1" }, "opp").href).toBe(
      "/opportunities#listing-opp",
    );
    expect(
      directoryBackLink("public", { page: "3", q: "lab" }, "opp").href,
    ).toBe("/opportunities?q=lab&page=3#listing-opp");
  });

  it("returns to the selected card or saved listing without accepting external redirect parameters", () => {
    const params = {
      from: "discover",
      card: "opp",
      q: "cardio & clinic",
      grade: "HS_10",
      sort: "best-fit",
      returnTo: "https://example.org",
      redirect_url: "//example.org",
    };
    expect(directoryBackLink("student", params, "opp").href).toBe(
      "/dashboard/student/discover?q=cardio+%26+clinic&grade=HS_10&sort=best-fit&card=opp",
    );
    expect(
      directoryBackLink("student", { ...params, from: "saved" }, "opp").href,
    ).toBe("/dashboard/student/saved#listing-opp");
    expect(
      directoryBackLink(
        "student",
        { ...params, from: "saved", page: "3" },
        "opp",
      ).href,
    ).toBe("/dashboard/student/saved?page=3#listing-opp");
    expect(
      directoryBackLink(
        "student",
        { from: "saved", page: "3&next=//example.org" },
        "opp",
      ).href,
    ).toBe("/dashboard/student/saved#listing-opp");
    expect(directoryBackLink("public", params, "opp").href).toBe(
      "/opportunities?q=cardio+%26+clinic&grade=HS_10&sort=best-fit#listing-opp",
    );
    expect(
      directoryBackLink("student", { from: "//example.org", page: "4" }, "opp")
        .href,
    ).toBe("/dashboard/student/opportunities?page=4#listing-opp");
  });
});

describe("opportunity requirements", () => {
  it("does not imply eligibility for omitted grades", () => {
    expect(educationLabel(["HS_9", "HS_11", "HS_12"])).toBe("Grades 9, 11, 12");
    expect(educationLabel(["HS_12", "HS_11"])).toBe("Grades 11–12");
    expect(
      educationLabel(["HS_9", "HS_10", "HS_11", "HS_12", "GRADUATE"]),
    ).toBe("High school · Graduate");
    expect(educationLabel([])).toBe("Education level not listed");
    expect(ageLabel(null, 16)).toBe("Up to age 16");
    expect(ageLabel(16, 16)).toBe("Age 16");
    expect(ageLabel(null, null)).toBeNull();
  });
  it("separates unknown dates from rolling applications and formats dates consistently", () => {
    expect(
      deadlineLabel({
        deadline: null,
        availabilityStatus: "OPEN",
        isRolling: false,
      }),
    ).toBe("No published deadline");
    expect(
      deadlineLabel({
        deadline: null,
        availabilityStatus: "ROLLING",
        isRolling: false,
      }),
    ).toBe("Rolling applications");
    expect(
      deadlineLabel({
        deadline: new Date("2028-01-05T00:00:00.000Z"),
        availabilityStatus: "OPEN",
        isRolling: false,
      }),
    ).toBe("Due Jan 5, 2028");
  });
  it("turns imported keys into readable labels without altering host notes", () => {
    expect(requirementLabel("maximumAge")).toBe("Maximum age");
    expect(requirementLabel("minimumGpa")).toBe("Minimum GPA");
    expect(requirementLabel("Ask about GPA.")).toBe("Ask about GPA.");
  });
});
