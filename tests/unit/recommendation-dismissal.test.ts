import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  embeddingFindMany: vi.fn(),
  embeddingFindUnique: vi.fn(),
  opportunityFindMany: vi.fn(),
  profileFindUnique: vi.fn(),
  candidateIds: vi.fn(),
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    $queryRaw: mocks.candidateIds,
    embeddingRecord: {
      findMany: mocks.embeddingFindMany,
      findUnique: mocks.embeddingFindUnique,
    },
    opportunity: { findMany: mocks.opportunityFindMany },
    studentProfile: { findUnique: mocks.profileFindUnique },
  },
}));
vi.mock("@/lib/ai/openai", () => ({
  createStructuredJsonResponse: vi.fn().mockResolvedValue(null),
}));

import { getRecommendedOpportunities } from "@/lib/matching/recommendations";

describe("persistent recommendation dismissal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.profileFindUnique.mockResolvedValue({
      applications: [],
      availability: [],
      city: null,
      country: null,
      interestedSpecialties: [],
      locationPreference: null,
      opportunityTypes: [],
      remotePreference: null,
      state: null,
      ageYears: null,
      gradeYear: null,
      certifications: [],
      resumes: [],
      savedOpportunities: [
        { opportunityId: "bookmarked-1" },
        { opportunityId: "dismissed-1" },
      ],
    });
    mocks.candidateIds.mockResolvedValue([{ id: "candidate" }]);
    mocks.opportunityFindMany.mockResolvedValue([]);
    mocks.embeddingFindMany.mockResolvedValue([]);
    mocks.embeddingFindUnique.mockResolvedValue(null);
  });
  it("excludes every SavedOpportunity so a bookmark is never offered as dismissible", async () => {
    await expect(getRecommendedOpportunities("profile-1")).resolves.toEqual([]);
    expect(mocks.profileFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "profile-1" },
        select: expect.objectContaining({
          savedOpportunities: expect.objectContaining({
            take: 48,
            where: { dismissedAt: null },
          }),
          applications: expect.objectContaining({ take: 48 }),
        }),
      }),
    );
    const sql = mocks.candidateIds.mock.calls[0][0];
    expect(sql.text).toContain("NOT EXISTS");
    expect(sql.text).toContain('FROM "SavedOpportunity"');
    expect(sql.text).toContain('FROM "Application"');
    expect(sql.text).not.toContain("dismissedAt");
    expect(sql.text).not.toContain("profile-1");
    expect(sql.values).toContain("profile-1");
    expect(mocks.opportunityFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 160,
        where: expect.objectContaining({
          id: { in: ["candidate"] },
          savedByStudents: { none: { studentProfileId: "profile-1" } },
          applications: { none: { studentProfileId: "profile-1" } },
        }),
      }),
    );
    expect(mocks.embeddingFindMany).toHaveBeenCalledTimes(1);
  });
});
