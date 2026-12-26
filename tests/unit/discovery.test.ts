import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  collections,
  matches,
  evaluate,
  type Candidate,
} from "@/lib/discovery/registry";
import { guides, findGuide } from "@/lib/discovery/guides";
import { discoveryPaths, highlights, resourcePaths } from "@/lib/discovery";

const mocks = vi.hoisted(() => ({ findMany: vi.fn(), raw: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { $queryRaw: mocks.raw, opportunity: { findMany: mocks.findMany } },
}));
beforeEach(() => {
  mocks.findMany.mockReset();
});

function sample(i: number): Candidate {
  return {
    id: "row" + i,
    organizationId: "host" + i,
    type: "RESEARCH",
    country: "USA",
    state: "TX",
    remoteType: "Hybrid",
    paidStatus: null,
    acceptedGradeLevels: ["HS_12"],
  };
}
const rows = Array.from({ length: 7 }, (_, i) => sample(i));
function find(slug: string) {
  const page = collections.find((p) => p.slug === slug);
  if (!page) throw Error("missing registry entry " + slug);
  return page;
}
describe("explore landing page quality", () => {
  it("uses distinct human-edited titles, guidance, searches and slugs", () => {
    for (const key of ["title", "context", "slug", "ask"] as const)
      expect(new Set(collections.map((p) => p[key])).size).toBe(
        collections.length,
      );
    for (const p of collections) {
      expect(p.slug).toMatch(/^[a-z0-9-]+$/);
      expect(p.minListings).toBeGreaterThanOrEqual(5);
      expect(p.minHosts).toBeGreaterThanOrEqual(3);
      expect(p.relatedSearches.length).toBeGreaterThanOrEqual(1);
      expect(findGuide(p.guide)).toBeDefined();
    }
  });
  it("requires local mode, US country and exact state, excluding nationwide virtual and unknown records", () => {
    const query = find("texas").query;
    expect(matches(sample(1), query)).toBe(true);
    expect(
      matches(
        {
          ...sample(1),
          state: "Texas",
          country: "United States",
          remoteType: "In person",
        },
        query,
      ),
    ).toBe(true);
    for (const change of [
      { country: null },
      { state: null },
      { state: "AZ" },
      { remoteType: "Remote" },
      { remoteType: null },
      { country: "UK" },
    ])
      expect(matches({ ...sample(1), ...change }, query)).toBe(false);
  });
  it("requires structured grade, type and compensation evidence", () => {
    const q = find("high-school-research").query;
    expect(matches(sample(0), q)).toBe(true);
    expect(matches({ ...sample(0), acceptedGradeLevels: [] }, q)).toBe(false);
    expect(matches({ ...sample(0), type: "PROGRAM" }, q)).toBe(false);
    const paid = find("paid-internships").query;
    for (const paidStatus of [null, "Stipend", "Unpaid", "Free"])
      expect(
        matches({ ...sample(0), type: "INTERNSHIP", paidStatus }, paid),
      ).toBe(false);
    expect(
      matches({ ...sample(0), type: "INTERNSHIP", paidStatus: "Paid" }, paid),
    ).toBe(true);
  });
  it("suppresses thin inventory and duplicate intent at the 80% overlap threshold", () => {
    const pool = [find("research"), find("texas")];
    expect(evaluate(rows.slice(0, 4), pool).active).toHaveLength(0);
    expect(
      evaluate(
        rows.map((r) => ({ ...r, organizationId: "same" })),
        pool,
      ).active,
    ).toHaveLength(0);
    const shared = rows.slice(0, 6);
    const overlap = evaluate(
      [
        ...shared,
        ...rows
          .slice(0, 4)
          .map((r, i) => ({ ...r, id: "v" + i, state: i > 1 ? "AZ" : "TX" })),
      ],
      pool,
    );
    expect(overlap.active).toHaveLength(1);
    expect(overlap.suppressed).toEqual([
      { slug: "texas", reason: "overlap: research" },
    ]);
  });
  it("uses the student directory visibility guard for both classification and examples", async () => {
    mocks.findMany.mockResolvedValue(rows);
    const mask = collections
      .map((p) => (matches(sample(0), p.query) ? "1" : "0"))
      .join("");
    mocks.raw
      .mockResolvedValueOnce([{ revision: BigInt(1) }])
      .mockResolvedValueOnce([
        { mask, n: 24, deadline: null, hosts: null },
        { mask: null, n: 0, deadline: null, hosts: collections.map(() => 10) },
      ]);
    const paths = await discoveryPaths();
    const sql = mocks.raw.mock.calls[1][0].sql;
    expect(sql).toContain("o.visibility = 'PUBLIC_DIRECTORY'");
    expect(sql).toContain("org.\"verificationStatus\" = 'VERIFIED'");
    expect(sql).toContain('NOT org."isSystemPlaceholder"');
    expect(sql).toContain("o.deadline >=");
    expect(sql).toContain("GROUP BY mask");
    expect(paths).toContain("/explore/research");
    expect(paths).not.toContain("/explore/remote");
    await highlights(find("high-school-research"));
    expect(mocks.findMany.mock.calls.at(-1)?.[0].where).toMatchObject({
      type: { in: ["RESEARCH"] },
      acceptedGradeLevels: { hasSome: ["HS_9", "HS_10", "HS_11", "HS_12"] },
    });
    await highlights(find("texas"));
    expect(mocks.findMany.mock.calls.at(-1)?.[0].where).toMatchObject({
      state: { in: ["TX", "Texas"] },
      remoteType: { in: ["In person", "Hybrid"] },
      country: { in: ["USA", "United States"] },
    });
    for (const [arg] of mocks.findMany.mock.calls) {
      expect(arg.where).toMatchObject({
        visibility: "PUBLIC_DIRECTORY",
        status: "PUBLISHED",
        verificationStatus: "VERIFIED",
        organization: {
          isSystemPlaceholder: false,
          verificationStatus: "VERIFIED",
        },
        availabilityStatus: { in: ["OPEN", "OPENING_SOON", "ROLLING"] },
        OR: [{ deadline: null }, { deadline: { gte: expect.any(Date) } }],
      });
      expect(arg.select).not.toHaveProperty("studentOwnerProfileId");
      expect(arg.select).not.toHaveProperty("verificationNotes");
    }
  });
  it("propagates database failures rather than writing a misleading static sitemap", async () => {
    mocks.raw.mockRejectedValueOnce(new Error("offline"));
    await expect(discoveryPaths()).rejects.toThrow("offline");
  });
});
describe("editorial collection", () => {
  it("publishes only linked, sourced guides with specific next steps", () => {
    expect(guides.length).toBeGreaterThanOrEqual(15);
    expect(new Set(resourcePaths()).size).toEqual(guides.length + 1);
    for (const guide of guides) {
      expect(guide.status).toBe("published");
      if (guide.published) expect(guide.reviewed >= guide.published).toBe(true);
      expect(guide.sections.length).toBeGreaterThanOrEqual(3);
      expect(guide.sources.length).toBeGreaterThanOrEqual(2);
      for (const s of guide.sources)
        expect(new URL(s.url).protocol).toBe("https:");
      expect(find(guide.collection)).toBeDefined();
      for (const other of guide.related) {
        expect(other).not.toBe(guide.slug);
        expect(findGuide(other)).toBeDefined();
      }
    }
  });
});
