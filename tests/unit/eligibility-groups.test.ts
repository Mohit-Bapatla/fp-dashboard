import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import {
  countVisibleEligibility,
  visibleEligibilityCounts,
} from "@/lib/matching/eligibility-groups";
import { getRecommendationProfile } from "@/lib/matching/recommendation-profile";

const db = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({ prisma: { $queryRaw: db.query } }));
const base = {
  n: 3,
  review: false,
  oversized: false,
  minimumAge: 14,
  acceptedGradeLevels: ["HS_11"],
  nextDeadline: null,
};
let revision = BigInt(0);
let rows: unknown[];
let queries: Prisma.Sql[];
const student = {
  city: "Not for public cache",
  gradeYear: "HS_11",
  ageYears: 16,
};
describe("public requirement groups and private profile isolation", () => {
  beforeEach(() => {
    revision++;
    rows = [base];
    queries = [];
    db.query.mockImplementation(
      async (parts: TemplateStringsArray, ...values: unknown[]) => {
        const query = Prisma.sql(parts, ...(values as Prisma.Sql[]));
        if (query.text.includes("PublicCatalogRevision")) return [{ revision }];
        queries.push(query);
        return rows;
      },
    );
  });
  it("falls back to exact SQL if a catalog load spans the UTC end-date boundary", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2027-01-31T23:59:59.999Z"));
      const pending = visibleEligibilityCounts(student);
      vi.setSystemTime(new Date("2027-02-01T00:00:00Z"));
      expect(await pending).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
  it("shares public grouping work without sharing the result of a match", async () => {
    rows = [
      base,
      { ...base, n: 2, review: true },
      { ...base, n: 7, minimumAge: 20 },
    ];
    const [first, second] = await Promise.all([
      visibleEligibilityCounts(student),
      visibleEligibilityCounts({ ...student, gradeYear: "COLLEGE_1" }),
    ]);
    expect(first).toEqual({
      STRONG_MATCH: 3,
      POSSIBLE_MATCH: 2,
      NOT_ELIGIBLE: 7,
    });
    expect(second).toEqual({
      STRONG_MATCH: 0,
      POSSIBLE_MATCH: 0,
      NOT_ELIGIBLE: 12,
    });
    expect(queries).toHaveLength(1);
    expect(queries[0].values).not.toContain(student.city);
    expect(queries[0].values).not.toContain(student.gradeYear);
    expect(queries[0].text).toContain(`o.visibility = 'PUBLIC_DIRECTORY'`);
    expect(queries[0].text).toContain(`org."verificationStatus" = 'VERIFIED'`);
    expect(queries[0].text).not.toContain("StudentProfile");
    revision++;
    rows = [{ ...base, n: 99 }];
    expect(await countVisibleEligibility(student, "STRONG_MATCH")).toBe(99);
    expect(queries).toHaveLength(2);
  });
  it("falls back for excessive cardinality, oversize data or a deadline crossed during computation", async () => {
    rows = Array.from({ length: 2049 }, () => base);
    expect(await visibleEligibilityCounts(student)).toBeNull();
    revision++;
    rows = [{ ...base, oversized: true }];
    expect(await visibleEligibilityCounts(student)).toBeNull();
    revision++;
    rows = [{ ...base, nextDeadline: new Date(0) }];
    expect(await visibleEligibilityCounts(student)).toBeNull();
  });
  it("does not scan the catalog when missing age makes a strong match impossible", async () => {
    expect(
      await countVisibleEligibility({ gradeYear: "HS_11" }, "STRONG_MATCH"),
    ).toBe(0);
    expect(queries).toHaveLength(0);
  });
  it("binds the account exactly once and bounds every private relation", async () => {
    rows = [];
    expect(await getRecommendationProfile("my-account")).toBeNull();
    const [query] = queries;
    expect(query.values).toEqual(["my-account"]);
    expect(query.text.match(/LIMIT 48/g)).toHaveLength(2);
    expect(query.text).toContain("LIMIT 75");
    expect(query.text).toContain('e."userId"=p."userId"');
    expect(query.text).toContain('h."dismissedAt" IS NULL');
    expect(query.text).not.toMatch(/email|parsedText|fileUrl|searchQuery/);
  });
});
