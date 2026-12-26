import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  groupLocations,
  locationGroup,
  states,
} from "@/components/opportunities/location-options";
import { listingEducationLabel } from "@/components/opportunities/opportunity-presentation";
import {
  BeforeApplying,
  OpportunityDescription,
} from "@/components/opportunities/opportunity-detail";
import { comparisonItem } from "@/components/opportunities/public-opportunity-card";
import { SaveHeart } from "@/components/opportunities/save-heart";

describe("narrative eligibility without grade codes", () => {
  function guidance(eligibilityRequirements: string | null) {
    const listing = { acceptedGradeLevels: [], eligibilityRequirements };
    return {
      label: listingEducationLabel(listing),
      note: renderToStaticMarkup(<BeforeApplying opportunity={listing} />),
    };
  }
  it("points to the host’s guidance without inventing a grade range", () => {
    const { label, note } = guidance(" Age 18+ or parent consent required. ");
    expect(label).toBe("See eligibility details");
    expect(note).toContain("Age 18+ or parent consent required.");
    expect(note).not.toContain("<details");
  });
  it("retains the complete long note using a native disclosure", () => {
    const text =
      "Ask about the enrollment requirements. ".repeat(9) + "Contact the host.";
    const { note } = guidance(text);
    expect(note).toContain(
      "<summary>Check eligibility before applying</summary>",
    );
    expect(note).toContain(text);
  });
  it("distinguishes missing notes from published grade codes", () => {
    expect(guidance("   ").label).toBe("Confirm grade level with host");
    expect(guidance(null).note).toContain("Confirm grade eligibility");
    const listing = {
      acceptedGradeLevels: ["HS_11", "HS_12"] as ("HS_11" | "HS_12")[],
      eligibilityRequirements: null,
    };
    expect(listingEducationLabel(listing)).toBe("Grades 11–12");
    expect(renderToStaticMarkup(<BeforeApplying opportunity={listing} />)).toBe(
      "",
    );
  });
});

describe("directory location choices", () => {
  it("places each state and DC in its own tile, accepting names and postal codes", () => {
    expect(states).toHaveLength(51);
    expect(new Set(states.map(([, , x, y]) => x + "," + y)).size).toBe(51);
    for (const [code, name] of states) {
      expect(locationGroup("Town, " + code)).toBe(code);
      expect(locationGroup("Town, " + name + ", United States")).toBe(code);
    }
  });

  it("retains exact filter values, including locations outside the tile map", () => {
    const grouped = groupLocations([
      "Austin, Texas",
      "Houston, TX, USA",
      "Washington, DC",
      "Remote",
      "Georgia",
      "Toronto, Ontario, Canada",
      "Portland, OR / Seattle, WA",
    ]);
    expect(grouped.get("TX")).toEqual(["Austin, Texas", "Houston, TX, USA"]);
    expect(grouped.get("DC")).toEqual(["Washington, DC"]);
    expect(grouped.get("other")).toEqual([
      "Remote",
      "Georgia",
      "Toronto, Ontario, Canada",
      "Portland, OR / Seattle, WA",
    ]);
  });
});

it("compares only listing facts and uses the effective application route", () => {
  const sample = {
    id: "example",
    title: "Research placement",
    type: "RESEARCH",
    shortDescription: "Summary",
    description: "Long description",
    organization: { name: "Sample host", contact: "Private contact" },
    location: "Austin, TX",
    city: null,
    state: null,
    country: null,
    remoteType: "In person",
    specialty: null,
    minimumAge: 16,
    maximumAge: null,
    acceptedGradeLevels: ["HS_10", "HS_12"],
    deadline: null,
    isRolling: false,
    opensAt: null,
    availabilityStatus: "OPEN",
    paidStatus: null,
    relationshipType: "EXTERNAL_PUBLIC",
    applicationMethod: "FP_INTERNAL",
    match: { score: 100 },
  } satisfies Parameters<typeof comparisonItem>[0] & {
    organization: { contact: string };
    match: { score: number };
  };
  expect(comparisonItem(sample, new Date(0), "/opportunities/example")).toEqual(
    {
      id: sample.id,
      href: "/opportunities/example",
      title: sample.title,
      host: sample.organization.name,
      type: "Research",
      location: "Austin, TX · In person",
      education: "Grades 10, 12 · Age 16+",
      application: "External application",
      deadline: "No published deadline",
      availability: "Open",
      money: "Check with host",
    },
  );
});

it("removes a repeated whole sentence without cutting into a longer thought", () => {
  const body = (shortDescription: string, description: string) =>
    renderToStaticMarkup(
      <OpportunityDescription
        opportunity={{ shortDescription, description }}
      />,
    );
  expect(body("First.", "First.")).toBe("");
  expect(body("First.", "First. Second.")).toContain(">Second.</p>");
  expect(body("Work", "Work with a team.")).toContain(">Work with a team.</p>");
});

it("renders saved marks immediately and reserves the fill wave for confirmation", () => {
  const empty = renderToStaticMarkup(<SaveHeart />);
  const saved = renderToStaticMarkup(<SaveHeart filled />);
  const response = renderToStaticMarkup(<SaveHeart filled confirmed />);
  expect(empty).toContain('stroke="#0c5940"');
  expect(saved).toContain('fill="#0c5940"');
  expect(empty + saved).not.toContain("clipPath");
  expect(response).toContain("clipPath");
  expect(empty + saved + response).not.toMatch(/black|#000/i);
});
