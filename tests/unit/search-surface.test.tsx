import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { JsonLd } from "@/components/marketing/json-ld";
import robots from "@/app/robots";
import { GET as key } from "@/app/indexnow-key.txt/route";
import { GET as llms } from "@/app/llms.txt/route";
import { sitemapResponse, feedResponse, xml } from "@/lib/public/search-xml";
const db = vi.hoisted(() => ({ findMany: vi.fn(), aggregate: vi.fn() }));
vi.mock("@/lib/public/catalog-cache", () => ({
  publicCatalogCache:
    (reader: (now: Date) => Promise<{ value: unknown }>) => async () =>
      (await reader(new Date())).value,
}));
vi.mock("@/lib/public/guide-counts", () => ({
  liveGuides: async () => [
    { slug: "physician-shadowing", count: 4 },
    { slug: "eligible-guide", count: 9 },
  ],
}));
vi.mock("@/lib/db/prisma", () => ({ prisma: { opportunity: db } }));
vi.mock("@/lib/discovery", () => ({
  discoveryPaths: async () => ["/resources", "/explore"],
}));
const visible = {
  visibility: "PUBLIC_DIRECTORY",
  status: "PUBLISHED",
  verificationStatus: "VERIFIED",
  organization: { verificationStatus: "VERIFIED", isSystemPlaceholder: false },
  availabilityStatus: { in: ["OPEN", "OPENING_SOON", "ROLLING"] },
  AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: expect.any(Date) } }] }],
  OR: [{ deadline: null }, { deadline: { gte: expect.any(Date) } }],
};
describe("public discovery surfaces", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    db.findMany.mockReset().mockResolvedValue([
      {
        id: "public-id",
        type: "RESEARCH",
        title: "A & B <C>",
        shortDescription: "</description><script>",
        organization: { name: "Example" },
        updatedAt: new Date("2026-06-01"),
        publishedAt: new Date("2026-05-01"),
      },
    ]);
    db.aggregate
      .mockReset()
      .mockResolvedValue({ _count: { _all: 1 }, _min: { deadline: null } });
  });
  it("limits sitemap to canonical visible pages", async () => {
    const body = await (await sitemapResponse()).text();
    expect(body).toContain(
      "https://www.futurephysicians.org/opportunities/public-id",
    );
    expect(body).toContain(
      "https://www.futurephysicians.org/opportunities/guides/eligible-guide",
    );
    expect(body).toContain("<lastmod>2026-06-01");
    expect(body).toContain("/opportunities/guides/physician-shadowing");
    expect(body).toContain("https://www.futurephysicians.org/sponsors");
    expect(body.match(/\/guides\/physician-shadowing</g)).toHaveLength(1);
    expect(db.aggregate).toHaveBeenCalledWith({
      where: visible,
      _count: { _all: true },
      _min: { deadline: true },
    });
    expect(body).not.toMatch(
      /sign-in|dashboard|data-deletion|vercel\.app|partner-onboarding/,
    );
    expect(db.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: visible,
        select: { id: true, updatedAt: true },
      }),
    );
  });
  it("bounds shards and rejects unknown paths", async () => {
    db.aggregate.mockResolvedValue({
      _count: { _all: 10001 },
      _min: { deadline: null },
    });
    expect(await (await sitemapResponse()).text()).toContain(
      "/sitemaps/opportunities-2.xml",
    );
    expect(db.findMany).not.toHaveBeenCalled();
    expect((await sitemapResponse("opportunities-3.xml")).status).toBe(404);
    expect((await sitemapResponse("../private")).status).toBe(404);
    await sitemapResponse("opportunities-2.xml");
    expect(db.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 10000, take: 10000 }),
    );
  });
  it("keeps the pages shard independent of size and declines oversized detail URLs", async () => {
    const page = await sitemapResponse("pages.xml");
    expect(page.status).toBe(200);
    expect(await page.text()).toContain(
      "/opportunities/guides/physician-shadowing",
    );
    expect(page.headers.get("cache-control")).toContain("must-revalidate");
    expect(db.aggregate).not.toHaveBeenCalled();
    expect(db.findMany).not.toHaveBeenCalled();
    db.findMany.mockResolvedValue([
      { id: "a".repeat(2048), updatedAt: new Date() },
    ]);
    expect((await sitemapResponse()).status).toBe(503);
  });
  it("does not cache incomplete results on errors", async () => {
    db.findMany.mockRejectedValue(new Error("private failure"));
    for (const response of [await sitemapResponse(), await feedResponse()]) {
      expect(response.status).toBe(503);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.text()).not.toContain("private");
    }
  });
  it("bounds RSS and escapes reader markup", async () => {
    const body = await (await feedResponse()).text();
    expect(body).toContain("A &amp; B &lt;C&gt;");
    expect(body).not.toContain("<script>");
    expect(db.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 25, where: visible }),
    );
    expect(xml("a\u0001b 🪴")).toBe("ab 🪴");
  });
  it("keeps markup out of JSON-LD", () => {
    const html = renderToStaticMarkup(
      <JsonLd data={{ name: "</script><script>bad" }} />,
    );
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(
      JSON.parse(html.slice(html.indexOf(">") + 1, html.lastIndexOf("<"))).name,
    ).toBe("</script><script>bad");
  });
  it("protects private paths and disables preview verification", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("INDEXNOW_KEY", "test-key-123");
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
    expect(key().status).toBe(404);
    vi.stubEnv("VERCEL_ENV", "production");
    expect(await key().text()).toBe("test-key-123");
    expect(JSON.stringify(robots())).toContain("/dashboard");
    expect(await llms().text()).not.toMatch(/vercel\.app|dashboard|\/api\//);
    vi.unstubAllEnvs();
  });
});
