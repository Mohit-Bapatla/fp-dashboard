import { beforeEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "@/generated/prisma/client";

const mocks = vi.hoisted(() => ({
  embeddingFindMany: vi.fn(),
  embeddingFindUnique: vi.fn(),
  opportunityFindMany: vi.fn(),
  raw: vi.fn(),
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    $queryRaw: mocks.raw,
    embeddingRecord: {
      findMany: mocks.embeddingFindMany,
      findUnique: mocks.embeddingFindUnique,
    },
    opportunity: { findMany: mocks.opportunityFindMany },
  },
}));
vi.mock("@/lib/ai/openai", () => ({
  createStructuredJsonResponse: vi.fn().mockResolvedValue(null),
}));

import { getRecommendedOpportunities } from "@/lib/matching/recommendations";

describe("persistent recommendation dismissal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.raw.mockResolvedValueOnce([
      {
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
      },
    ]);
    mocks.raw.mockResolvedValue([{ id: "candidate" }]);
    mocks.opportunityFindMany.mockResolvedValue([]);
    mocks.embeddingFindMany.mockResolvedValue([]);
    mocks.embeddingFindUnique.mockResolvedValue(null);
  });
  it("excludes every SavedOpportunity so a bookmark is never offered as dismissible", async () => {
    await expect(getRecommendedOpportunities("profile-1")).resolves.toEqual([]);
    const [parts, ...values] = mocks.raw.mock.calls[0];
    const profile = Prisma.sql(parts, ...values);
    expect(profile.text).toContain('h."dismissedAt" IS NULL');
    expect(profile.text.match(/LIMIT 48/g)).toHaveLength(2);
    expect(profile.values).toEqual(["profile-1"]);
    const sql = mocks.raw.mock.calls[1][0];
    expect(sql.text).toContain("o.id NOT IN");
    expect(sql.text).toContain('s."opportunityId" IS NOT NULL');
    expect(sql.text).toContain('a."opportunityId" IS NOT NULL');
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
