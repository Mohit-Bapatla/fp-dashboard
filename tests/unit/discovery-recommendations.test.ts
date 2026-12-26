import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRecommendedOpportunities } from "@/lib/matching/recommendations";

const db = vi.hoisted(() => ({
  profile: vi.fn(),
  list: vi.fn(),
  page: vi.fn(),
  embeddings: vi.fn(),
}));
vi.mock("@/lib/matching/recommendation-profile", () => ({
  getRecommendationProfile: db.profile,
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    $queryRaw: db.page,
    embeddingRecord: { findMany: db.embeddings },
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
    vi.clearAllMocks();
    db.page.mockResolvedValue([{ id: "a" }]);
    db.embeddings.mockResolvedValue([]);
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

  it("rejects a fee when avoiding fees and never infers free", async () => {
    db.profile.mockResolvedValue({ ...profile, feePreference: "AVOID_FEES" });
    db.list.mockResolvedValue([
      row,
      { ...row, id: "tuition", paidStatus: "tuition: $499" },
      { ...row, id: "fee", paidStatus: "Fee required" },
    ]);
    expect(
      (await getRecommendedOpportunities("me", { now })).map(
        (item) => item.opportunity.id,
      ),
    ).toEqual(["a"]);
    db.profile.mockResolvedValue({ ...profile, feePreference: "FREE_ONLY" });
    db.list.mockResolvedValue([
      { ...row, paidStatus: "Unpaid" },
      { ...row, id: "b", paidStatus: null },
    ]);
    expect(await getRecommendedOpportunities("me", { now })).toEqual([]);
  });
  it("limits new opportunities to the requested interval", async () => {
    db.list.mockResolvedValue([
      row,
      { ...row, id: "past", publishedAt: new Date(+now - 86400001) },
      { ...row, id: "future", publishedAt: new Date(+now + 1) },
      { ...row, id: "new", publishedAt: new Date(+now - 86400000) },
    ]);
    const result = await getRecommendedOpportunities("me", {
      section: "new",
      now,
      since: new Date(+now - 86400000),
    });
    expect(result.map((item) => item.opportunity.id)).toEqual(["new"]);
  });
  it("never relaxes an explicit remote-only constraint", async () => {
    db.profile.mockResolvedValue({
      ...profile,
      remotePreference: "Remote only",
    });
    db.list.mockResolvedValue([
      row,
      { ...row, id: "remote", remoteType: "Virtual" },
      { ...row, id: "unknown", remoteType: null },
    ]);
    expect(
      (await getRecommendedOpportunities("me", { now })).map(
        (item) => item.opportunity.id,
      ),
    ).toEqual(["remote"]);
  });
  it("uses existing vectors only for bounded, selected candidates", async () => {
    db.embeddings
      .mockResolvedValueOnce([
        {
          entityType: "STUDENT_PROFILE",
          embedding: [1, 0],
          model: "lab",
          dimensions: 2,
        },
      ])
      .mockResolvedValueOnce([{ entityId: "a", embedding: [1, 0] }]);
    const result = await getRecommendedOpportunities("me", { now });
    expect(result[0].vectorSimilarity).toBe(1);
    expect(db.embeddings).toHaveBeenLastCalledWith(
      expect.objectContaining({
        take: 1,
        where: {
          entityType: "OPPORTUNITY",
          entityId: { in: ["a"] },
          model: "lab",
          dimensions: 2,
        },
      }),
    );
    expect(result[0].opportunity).not.toHaveProperty("description");
  });
  it("does not read any other profile or produce a default deck for a missing profile ID", async () => {
    db.profile.mockResolvedValue(null);
    expect(await getRecommendedOpportunities("other", { now })).toEqual([]);
    expect(db.profile).toHaveBeenCalledWith("other");
    expect(db.page).not.toHaveBeenCalled();
    expect(db.embeddings).not.toHaveBeenCalled();
  });
  it("does not run any candidate detail queries for an empty ID page", async () => {
    db.page.mockResolvedValue([]);
    expect(await getRecommendedOpportunities("me", { now })).toEqual([]);
    expect(db.list).not.toHaveBeenCalled();
    expect(db.embeddings).not.toHaveBeenCalled();
  });
});
