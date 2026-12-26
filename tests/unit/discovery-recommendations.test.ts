import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRecommendedOpportunities } from "@/lib/matching/recommendations";

const db = vi.hoisted(() => ({ profile: vi.fn(), list: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    studentProfile: { findUnique: db.profile },
    opportunity: { findMany: db.list },
  },
}));
const now = new Date("2026-12-20T12:00Z");
const profile = {
  country: "United States",
  ageYears: 16,
  state: "TX",
  gradeYear: "HS_11",
  opportunityTypes: ["RESEARCH"],
  resumes: [],
  applications: [],
  interestedSpecialties: ["Cardiology"],
  availability: [],
  savedOpportunities: [],
};
const row = {
  id: "a",
  title: "Summer cardiology",
  type: "RESEARCH",
  specialty: "Cardiology",
  state: "TX",
  acceptedGradeLevels: ["HS_11"],
  minimumAge: 16,
  availabilityStatus: "OPEN",
  deadline: null,
  opensAt: null,
  organization: { name: "Clinic" },
  paidStatus: "Free",
  remoteType: "In person",
};
describe("student discovery", () => {
  beforeEach(() => {
    db.profile.mockResolvedValue(profile);
    db.list.mockResolvedValue([row]);
  });
  it("applies age, deadline and grade ahead of fit", async () => {
    db.list.mockResolvedValue([
      { ...row, minimumAge: 17 },
      { ...row, acceptedGradeLevels: ["COLLEGE_1"] },
      { ...row, deadline: new Date(+now - 1) },
    ]);
    expect(await getRecommendedOpportunities("me", { now })).toEqual([]);
  });
  it("does not certify an unconfirmed requirement", async () => {
    db.list.mockResolvedValue([{ ...row, minimumGpa: 3.7 }]);
    expect(
      (await getRecommendedOpportunities("me", { now }))[0].eligibility
        .category,
    ).toBe("POSSIBLE_MATCH");
  });
  it("does not call unpaid or unspecified opportunities free", async () => {
    db.list.mockResolvedValue([
      row,
      { ...row, id: "b", paidStatus: "Unpaid" },
      { ...row, id: "c", paidStatus: null },
    ]);
    expect(
      (await getRecommendedOpportunities("me", { section: "free", now })).map(
        (x) => x.opportunity.id,
      ),
    ).toEqual(["a"]);
  });
  it("supports a remote college student seeking pay", async () => {
    db.profile.mockResolvedValue({
      ...profile,
      ageYears: 20,
      gradeYear: "COLLEGE_3",
      paidOnlyPreference: true,
      remotePreference: "Remote",
    });
    const remote = {
      ...row,
      acceptedGradeLevels: ["COLLEGE_3"],
      remoteType: "Remote",
    };
    db.list.mockResolvedValue([
      remote,
      { ...remote, id: "paid", paidStatus: "Stipend" },
    ]);
    expect(
      (await getRecommendedOpportunities("me", { section: "remote", now })).map(
        (x) => x.opportunity.id,
      ),
    ).toEqual(["paid"]);
  });
  it("diversifies deterministic results by host", async () => {
    db.list.mockResolvedValue([
      row,
      { ...row, id: "b" },
      { ...row, id: "c", organization: { name: "Hospital" } },
    ]);
    expect(
      (await getRecommendedOpportunities("me", { now })).map(
        (x) => x.opportunity.id,
      ),
    ).toEqual(["a", "c", "b"]);
  });
  it("can rank a first visit with only education level and category", async () => {
    const result = await getRecommendedOpportunities(null, {
      quick: { grade: "HS_11", topic: "RESEARCH" },
      now,
    });
    expect(result[0].eligibility.category).toBe("POSSIBLE_MATCH");
    expect(result[0].match.reasons.join(" ")).toContain("research");
  });
  it("uses saves but never dismissals as positive evidence", async () => {
    db.profile.mockResolvedValue({
      ...profile,
      savedOpportunities: [
        { opportunityId: "other", opportunity: row, dismissedAt: now },
      ],
    });
    expect(
      await getRecommendedOpportunities("me", { section: "saved", now }),
    ).toHaveLength(0);
    db.profile.mockResolvedValue({
      ...profile,
      savedOpportunities: [
        { opportunityId: "other", opportunity: row, dismissedAt: null },
      ],
    });
    expect(
      await getRecommendedOpportunities("me", { section: "saved", now }),
    ).toHaveLength(1);
  });
});
