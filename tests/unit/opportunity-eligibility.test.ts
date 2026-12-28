import { describe, expect, it } from "vitest";

import { evaluateOpportunityEligibility } from "@/lib/matching/opportunity-eligibility";

const open = { availabilityStatus: "OPEN" };

describe("evaluateOpportunityEligibility", () => {
  it("treats a missing profile and requirements as unknown, not ineligible", () => {
    const result = evaluateOpportunityEligibility({
      opportunity: open,
      student: null,
    });
    expect(result.category).toBe("POSSIBLE_MATCH");
    expect(result.blockingReasons).toEqual([]);
    expect(result.unknowns.length).toBeGreaterThan(0);
  });

  it("blocks explicit minimum and maximum age failures", () => {
    expect(
      evaluateOpportunityEligibility({
        opportunity: { ...open, minimumAge: 18 },
        student: { ageYears: 16 },
      }).category,
    ).toBe("NOT_ELIGIBLE");
    expect(
      evaluateOpportunityEligibility({
        opportunity: { ...open, maximumAge: 18 },
        student: { ageYears: 20 },
      }).category,
    ).toBe("NOT_ELIGIBLE");
  });

  it("confirms an accepted grade and blocks an explicit mismatch", () => {
    const opportunity = { ...open, acceptedGradeLevels: ["11th", "12th"] };
    expect(
      evaluateOpportunityEligibility({
        opportunity,
        student: { gradeYear: "11th" },
      }).confirmedMatches,
    ).toContain("Accepts your current grade level.");
    expect(
      evaluateOpportunityEligibility({
        opportunity,
        student: { gradeYear: "10th" },
      }).category,
    ).toBe("NOT_ELIGIBLE");
  });

  it("blocks expired deadlines and closed listings", () => {
    expect(
      evaluateOpportunityEligibility({
        now: new Date("2026-02-01"),
        opportunity: { ...open, deadline: new Date("2026-01-01") },
        student: null,
      }).category,
    ).toBe("NOT_ELIGIBLE");
    expect(
      evaluateOpportunityEligibility({
        opportunity: { availabilityStatus: "CLOSED" },
        student: null,
      }).category,
    ).toBe("NOT_ELIGIBLE");
  });

  it("does not infer citizenship eligibility from unstructured requirements", () => {
    const result = evaluateOpportunityEligibility({
      opportunity: { ...open },
      student: {},
    });
    expect(result.blockingReasons).toEqual([]);
  });

  it("returns strong match for explicit and soft preference alignment", () => {
    const result = evaluateOpportunityEligibility({
      opportunity: {
        ...open,
        acceptedGradeLevels: ["HS_12"],
        minimumAge: 16,
        maximumAge: 20,
        specialty: "Pediatrics",
        type: "RESEARCH",
      },
      student: {
        ageYears: 18,
        gradeYear: "12",
        interestedSpecialties: ["Pediatrics"],
        opportunityTypes: ["RESEARCH"],
      },
    });
    expect(result.category).toBe("STRONG_MATCH");
  });

  it("does not return strong match while material requirements are unknown", () => {
    const result = evaluateOpportunityEligibility({
      opportunity: { ...open, specialty: "Pediatrics", type: "RESEARCH" },
      student: {
        interestedSpecialties: ["Pediatrics"],
        opportunityTypes: ["RESEARCH"],
      },
    });
    expect(result.confirmedMatches).toHaveLength(2);
    expect(result.unknowns.length).toBeGreaterThan(0);
    expect(result.category).toBe("POSSIBLE_MATCH");
  });

  it("never rejects when student information is missing", () => {
    const result = evaluateOpportunityEligibility({
      opportunity: { ...open, minimumAge: 18, requiredCertifications: ["CPR"] },
      student: {},
    });
    expect(result.category).toBe("POSSIBLE_MATCH");
    expect(result.blockingReasons).toEqual([]);
  });
});

describe("eligibility evidence", () => {
  const matched = { ...open, minimumAge: 16, acceptedGradeLevels: ["HS_12"] };
  const profile = { ageYears: 17, gradeYear: "12th grade", country: "USA" };
  const classify = (
    overrides: Parameters<
      typeof evaluateOpportunityEligibility
    >[0]["opportunity"],
    student = profile,
  ) =>
    evaluateOpportunityEligibility({
      student,
      opportunity: { ...matched, ...overrides },
    });
  it.each([
    { minimumGpa: 3.5 },
    { requiredExperience: "Previous research" },
    { parentPermissionRequired: true },
    { workAuthorizationRequired: true },
    { citizenshipRequirement: "Citizens only" },
    { residencyRequirement: "Regional only" },
    { eligibilityUnknowns: ["Other restrictions"] },
  ])("requires additional checks for %o", (requirement) => {
    expect(classify(requirement)).toMatchObject({
      category: "POSSIBLE_MATCH",
      insufficientInformation: false,
      blockingReasons: [],
    });
  });
  it("never treats a host city as a local restriction on a nationwide listing", () => {
    expect(
      classify({ geographicScope: "United States Nationwide", city: "Boston" })
        .category,
    ).toBe("STRONG_MATCH");
    expect(
      classify(
        { geographicScope: "National", city: "Boston" },
        { ...profile, country: "Canada" },
      ).category,
    ).toBe("POSSIBLE_MATCH");
  });
  it("distinguishes preferences from verified requirements without changing filter membership", () => {
    expect(
      evaluateOpportunityEligibility({
        opportunity: { ...open, type: "RESEARCH" },
        student: { opportunityTypes: ["RESEARCH"] },
      }),
    ).toMatchObject({
      category: "POSSIBLE_MATCH",
      insufficientInformation: true,
    });
    expect(classify({ minimumAge: 18 })).toMatchObject({
      category: "NOT_ELIGIBLE",
      insufficientInformation: false,
    });
  });
  it("treats non-grade property names as unknown", () => {
    expect(
      classify({}, { ...profile, gradeYear: "constructor" }).category,
    ).toBe("POSSIBLE_MATCH");
  });
});
