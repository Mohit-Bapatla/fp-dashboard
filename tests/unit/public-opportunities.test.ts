import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  count: vi.fn(),
  privateCount: vi.fn(),
  prefix: vi.fn(),
  raw: vi.fn(),
  opportunityFindFirst: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    $queryRaw: mocks.raw,
    opportunity: { findFirst: mocks.opportunityFindFirst },
  },
}));

vi.mock("@/lib/matching/eligibility-groups", () => ({
  countVisibleEligibility: mocks.privateCount,
  latestPublicIds: mocks.prefix,
}));

vi.mock("@/lib/public/directory-facets", () => ({
  getPublicDirectoryCount: mocks.count,
  getPublicOpportunityFilterOptions: vi.fn(),
}));

import { Prisma } from "@/generated/prisma/client";
import {
  getPublicOpportunities,
  getPublicOpportunity,
  getPublicOpportunityPage,
} from "@/lib/public/opportunities";

describe("public opportunity data access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.count.mockResolvedValue(0);
    mocks.privateCount.mockResolvedValue(null);
    mocks.prefix.mockResolvedValue(["one", "two", "three"]);
    mocks.raw.mockResolvedValue([]);
  });

  function query() {
    const [template, ...params] = mocks.raw.mock.calls.at(-1)!;
    return Prisma.sql(template, ...params);
  }

  it("clamps an empty result and skips the card read", async () => {
    expect(
      await getPublicOpportunityPage({
        page: 4,
        pageSize: 12,
        sort: "deadline",
      }),
    ).toEqual({
      totalCount: 0,
      page: 1,
      totalPages: 1,
      opportunities: [],
      pageSize: 12,
    });
    expect(mocks.count).toHaveBeenCalledOnce();
    expect(mocks.raw).not.toHaveBeenCalled();
  });

  it("uses matching index order and a deterministic tie-breaker for numbered pages", async () => {
    mocks.count.mockResolvedValue(125);
    await getPublicOpportunityPage({ page: 4, pageSize: 12, sort: "deadline" });
    const sql = query();
    expect(sql.text).toContain(
      'o.deadline ASC NULLS LAST, o."publishedAt" DESC, o.id ASC',
    );
    expect(sql.values.slice(-2)).toEqual([12, 36]);
  });

  it("clamps to the last fractional page and reads it from the opposite edge", async () => {
    mocks.count.mockResolvedValue(25);
    const result = await getPublicOpportunityPage({ page: 9, pageSize: 12 });
    expect(result).toMatchObject({
      page: 3,
      pageSize: 12,
      totalCount: 25,
      totalPages: 3,
    });
    const sql = query();
    expect(sql.text).toContain(
      'o."publishedAt" ASC, o."createdAt" ASC, o.id DESC',
    );
    expect(sql.text).toContain(
      'o."publishedAt" DESC, o."createdAt" DESC, o.id ASC',
    );
    expect(sql.values.slice(-2)).toEqual([1, 0]);
  });

  it("combines every publication constraint with the effective external flow filter", async () => {
    await getPublicOpportunities({
      applicationMethod: "EXTERNAL_PORTAL",
      limit: 100000,
    });
    const sql = query();
    expect(sql.text).toContain(`o.visibility = 'PUBLIC_DIRECTORY'`);
    expect(sql.text).toContain(
      `o."availabilityStatus" IN ('OPEN', 'OPENING_SOON', 'ROLLING')`,
    );
    expect(sql.text).toContain("o.deadline IS NULL OR o.deadline >=");
    expect(sql.text).toContain(`o.status = 'PUBLISHED'`);
    expect(sql.text).toContain(`o."verificationStatus" = 'VERIFIED'`);
    expect(sql.text).toContain(`org."verificationStatus" = 'VERIFIED'`);
    expect(sql.text).toContain(`NOT org."isSystemPlaceholder"`);
    expect(sql.text).toContain(
      `(o."relationshipType" = 'EXTERNAL_PUBLIC' OR o."applicationMethod" = 'EXTERNAL_PORTAL')`,
    );
    expect(sql.values.at(-1)).toBe(100);
  });

  it("never shares student filters with public catalog totals", async () => {
    await getPublicOpportunityPage(
      {},
      {
        student: { ageYears: 17, gradeYear: "HS_11" },
        category: "NOT_ELIGIBLE",
      },
    );
    expect(mocks.count).not.toHaveBeenCalled();
    expect(query().text).toContain("WITH hits AS MATERIALIZED");
    expect(query().values).toContain("HS_11");
    expect(query().values).toContain(17);
  });

  it("rechecks the public prefix and falls back for a sparse personalized page", async () => {
    mocks.privateCount.mockResolvedValue(2);
    mocks.raw
      .mockResolvedValueOnce([{ id: "one", officialApplicationUrl: null }])
      .mockResolvedValueOnce([
        { id: "one", officialApplicationUrl: null },
        { id: "outside", officialApplicationUrl: null },
      ]);
    const result = await getPublicOpportunityPage(
      {},
      {
        student: { ageYears: 17, gradeYear: "HS_11" },
        category: "STRONG_MATCH",
      },
    );
    expect(result.opportunities.map((item) => item.id)).toEqual([
      "one",
      "outside",
    ]);
    expect(mocks.count).not.toHaveBeenCalled();
    expect(mocks.prefix).toHaveBeenCalledOnce();
    expect(mocks.raw).toHaveBeenCalledTimes(2);
    const [parts, ...args] = mocks.raw.mock.calls[0];
    const first = Prisma.sql(parts, ...args);
    expect(first.values).toContainEqual(["one", "two", "three"]);
    expect(first.values).toContain(17);
    expect(first.text).toContain(`o.visibility = 'PUBLIC_DIRECTORY'`);
    expect(query().values).toContain("HS_11");
    expect(query().values).not.toContainEqual(["one", "two", "three"]);
  });

  it("never applies a catalog-wide eligibility count to a second filter", async () => {
    await getPublicOpportunityPage(
      { type: "RESEARCH" },
      {
        student: { ageYears: 17, gradeYear: "HS_11" },
        category: "POSSIBLE_MATCH",
      },
    );
    expect(mocks.privateCount).not.toHaveBeenCalled();
    expect(query().text).toContain("WITH hits AS MATERIALIZED");
  });

  it("sanitizes external links on summaries", async () => {
    mocks.raw.mockResolvedValueOnce([
      { id: "a", officialApplicationUrl: "javascript:void(0)" },
    ]);
    const items = await getPublicOpportunities();
    expect(items[0].officialApplicationUrl).toBeNull();
  });

  it("uses one visibility-filtered lookup for detail routes", async () => {
    mocks.opportunityFindFirst.mockResolvedValue(null);

    await expect(getPublicOpportunity(" private-id ")).resolves.toBeNull();

    expect(mocks.opportunityFindFirst).toHaveBeenCalledTimes(1);
    expect(mocks.opportunityFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          AND: [
            expect.objectContaining({
              status: "PUBLISHED",
              verificationStatus: "VERIFIED",
            }),
            { id: "private-id" },
          ],
        },
      }),
    );
  });

  it.each(["P2021", "P2022"])(
    "returns the not-found state for schema drift error %s",
    async (code) => {
      mocks.opportunityFindFirst.mockRejectedValue({ code });

      await expect(getPublicOpportunity("opp-1")).resolves.toBeNull();
    },
  );

  it("does not hide unrelated database failures", async () => {
    const error = new Error("database unavailable");
    mocks.opportunityFindFirst.mockRejectedValue(error);

    await expect(getPublicOpportunity("opp-1")).rejects.toBe(error);
  });
});
