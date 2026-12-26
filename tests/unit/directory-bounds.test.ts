import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSimilarOpportunities } from "@/lib/matching/similar-opportunities";
import { storedSimilarities } from "@/lib/matching/vector-similarity";
import { getStudentSavedPage } from "@/lib/student/saved-page";
import { getStudentDirectoryPage } from "@/lib/student/directory-page";
import { getDirectoryFilters } from "@/lib/student/opportunity-filters";

const db = vi.hoisted(() => ({
  candidates: vi.fn(),
  eligibility: vi.fn(),
  specialties: vi.fn(),
  source: vi.fn(),
  vectors: vi.fn(),
  cards: vi.fn(),
  groups: vi.fn(),
  saves: vi.fn(),
  savedCount: vi.fn(),
  resume: vi.fn(),
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    $queryRaw: db.candidates,
    embeddingRecord: { findUnique: db.source, findMany: db.vectors },
    opportunity: { findMany: db.cards },
    savedOpportunity: {
      groupBy: db.groups,
      findMany: db.saves,
      count: db.savedCount,
    },
    resume: { findFirst: db.resume },
  },
}));
vi.mock("@/lib/matching/eligibility-groups", () => ({
  visibleEligibilityCounts: db.eligibility,
}));
vi.mock("@/lib/public/directory-facets", () => ({
  getCompleteSpecialties: db.specialties,
  getPublicDirectoryCount: async () => 1500,
}));
const source = {
  id: "a",
  type: "RESEARCH",
  specialty: "Internal medicine",
} as const;
const profile: Parameters<typeof getStudentDirectoryPage>[0]["profile"] = {
  id: "me",
  availability: [],
  interestedSpecialties: [],
  opportunityTypes: ["RESEARCH"],
  city: null,
  country: null,
  state: null,
  locationPreference: null,
  remotePreference: null,
};
const filters = getDirectoryFilters(
  { sort: "best-fit" },
  { locations: [], paidStatuses: [], remoteTypes: [], specialties: [] },
  "student",
);

describe("personalized page limits", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.source.mockResolvedValue({
      model: "synthetic",
      dimensions: 2,
      embedding: [1, 0],
    });
    db.cards.mockResolvedValue([]);
    db.vectors.mockResolvedValue([]);
    db.saves.mockResolvedValue([]);
    db.savedCount.mockResolvedValue(0);
    db.resume.mockResolvedValue(null);
    db.eligibility.mockResolvedValue({
      STRONG_MATCH: 200,
      POSSIBLE_MATCH: 1000,
      NOT_ELIGIBLE: 300,
    });
    db.specialties.mockResolvedValue(["Biology", "Cardiology"]);
  });
  it("uses absolute four-page vector windows with only one page of cards and flags", async () => {
    const candidates = Array.from({ length: 48 }, (_, n) => ({
      id: String(n),
      score: 1,
      priority: 0,
    }));
    db.candidates.mockResolvedValue(candidates);
    db.vectors
      .mockResolvedValueOnce([
        {
          entityType: "STUDENT_PROFILE",
          model: "m",
          embedding: [1, 0],
          dimensions: 2,
        },
      ])
      .mockResolvedValueOnce([{ entityId: "47", embedding: [1, 0] }]);
    await getStudentDirectoryPage({ filters, profile, requestedPage: 5 });
    expect(db.candidates.mock.calls[0][0].values.slice(-2)).toEqual([48, 48]);
    const ids = ["47", ...candidates.slice(1, 12).map(({ id }) => id)];
    expect(db.cards).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 12,
        where: expect.objectContaining({
          id: { in: ids },
          visibility: "PUBLIC_DIRECTORY",
        }),
      }),
    );
    expect(db.saves).toHaveBeenCalledWith({
      take: 12,
      where: {
        studentProfileId: "me",
        opportunityId: { in: ids },
        dismissedAt: null,
      },
      select: { opportunityId: true },
    });
  });
  it("uses a specialty index only when all 48 rows beat every omitted fit", async () => {
    const person = {
      ...profile!,
      ageYears: 18,
      gradeYear: "HS_12",
      city: "Austin",
      interestedSpecialties: ["Cardiology"],
    };
    db.candidates.mockResolvedValue(
      Array.from({ length: 48 }, (_, n) => ({
        id: String(n),
        priority: 0,
        score: 50,
      })),
    );
    await getStudentDirectoryPage({
      filters,
      profile: person,
      requestedPage: 1,
    });
    expect(db.candidates).toHaveBeenCalledOnce();
    expect(db.candidates.mock.calls[0][0].text).toContain(
      "left(lower(btrim(o.specialty)),64)",
    );
  });
  it("does not shortcut on a tied score, an incomplete facet or a short category", async () => {
    const person = {
      ...profile!,
      ageYears: 18,
      gradeYear: "HS_12",
      city: "Austin",
      remotePreference: "Remote",
      interestedSpecialties: ["Cardiology"],
    };
    db.candidates.mockResolvedValue(
      Array.from({ length: 48 }, (_, n) => ({
        id: String(n),
        priority: 0,
        score: 60,
      })),
    );
    await getStudentDirectoryPage({
      filters,
      profile: person,
      requestedPage: 1,
    });
    expect(db.candidates).toHaveBeenCalledTimes(2);
    expect(db.candidates.mock.calls[1][0].text).not.toContain(
      "left(lower(btrim(o.specialty)),64)",
    );
    db.candidates.mockClear();
    db.specialties.mockResolvedValue(null);
    await getStudentDirectoryPage({
      filters,
      profile: person,
      requestedPage: 1,
    });
    expect(db.candidates).toHaveBeenCalledOnce();
    expect(db.candidates.mock.calls[0][0].text).not.toContain(
      "left(lower(btrim(o.specialty)),64)",
    );
    db.candidates.mockClear();
    db.eligibility.mockResolvedValue({
      STRONG_MATCH: 1,
      POSSIBLE_MATCH: 1499,
      NOT_ELIGIBLE: 0,
    });
    await getStudentDirectoryPage({
      filters,
      profile: person,
      requestedPage: 1,
    });
    expect(db.candidates).toHaveBeenCalledOnce();
    expect(db.candidates.mock.calls[0][0].text).toContain("WHEN NOT");
  });
  it("does not read saved flags or embeddings for an incomplete profile", async () => {
    db.candidates.mockResolvedValue([{ id: "1", score: 0, priority: 0 }]);
    await getStudentDirectoryPage({ filters, profile: null, requestedPage: 2 });
    expect(db.candidates.mock.calls[0][0].values.slice(-2)).toEqual([12, 12]);
    expect(db.vectors).not.toHaveBeenCalled();
    expect(db.saves).not.toHaveBeenCalled();
    expect(db.savedCount).not.toHaveBeenCalled();
    expect(db.resume).not.toHaveBeenCalled();
  });
  it("uses the same owner and visibility rules for saved totals, alerts and cards", async () => {
    db.groups.mockResolvedValue([
      { followReopening: true, _count: { _all: 4 } },
      { followReopening: false, _count: { _all: 25 } },
    ]);
    const page = await getStudentSavedPage("me", 500);
    expect(page).toMatchObject({
      page: 2,
      totalPages: 2,
      alerts: 4,
      totalCount: 29,
    });
    const where = db.groups.mock.calls[0][0].where;
    expect(where).toMatchObject({ studentProfileId: "me", dismissedAt: null });
    expect(db.saves).toHaveBeenCalledWith(
      expect.objectContaining({ where, skip: 20, take: 20 }),
    );
    expect(
      db.saves.mock.calls[0][0].select.opportunity.select,
    ).not.toHaveProperty("description");
  });
  it("short-circuits when the source listing has no valid embedding", async () => {
    db.source.mockResolvedValue({
      model: "a",
      dimensions: 3,
      embedding: [1, 0],
    });
    expect(await getSimilarOpportunities(source)).toEqual([]);
    expect(db.candidates).not.toHaveBeenCalled();
    expect(db.cards).not.toHaveBeenCalled();
  });
  it("rechecks visibility and never fetches unrelated or incompatible embeddings", async () => {
    const ids = ["b", "c", "d", "hidden"];
    db.candidates.mockResolvedValue(ids.map((id) => ({ id })));
    db.cards.mockResolvedValue([{ id: "c" }, { id: "b" }, { id: "d" }]);
    db.vectors.mockResolvedValue([
      { entityId: "b", embedding: [0, 1] },
      { entityId: "c", embedding: [1, 1] },
      { entityId: "hidden", embedding: [1, 0] },
      { entityId: "d", embedding: [1, 0] },
    ]);
    const related = await getSimilarOpportunities(source);
    expect(related.map(({ id }) => id)).toEqual(["d", "c"]);
    expect(db.vectors).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 4,
        where: {
          entityType: "OPPORTUNITY",
          entityId: { in: ids },
          model: "synthetic",
          dimensions: 2,
        },
      }),
    );
    expect(db.cards).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 4,
        where: expect.objectContaining({
          id: { in: ids },
          visibility: "PUBLIC_DIRECTORY",
          verificationStatus: "VERIFIED",
        }),
      }),
    );
  });
  it("scopes evidence to the selected account and most recent resume", async () => {
    db.vectors.mockResolvedValueOnce([
      {
        entityType: "STUDENT_PROFILE",
        model: "p",
        dimensions: 2,
        embedding: [1, 0],
      },
      { entityType: "RESUME", model: "r", dimensions: 2, embedding: [0, 1] },
    ]);
    await storedSimilarities("learner", "latest", ["a"]);
    expect(db.vectors.mock.calls[0][0].where.OR).toEqual([
      { entityType: "STUDENT_PROFILE", entityId: "learner" },
      { entityType: "RESUME", entityId: "latest" },
    ]);
    expect(db.vectors.mock.calls[1][0].where.model).toBe("r");
  });
});
