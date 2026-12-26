import { expect, test } from "vitest";
import { appendFileSync } from "node:fs";
import { prisma } from "@/lib/db/prisma";
import { guides, guideWhere, minListings } from "@/lib/public/guides";
import { readGuideCounts, liveGuides } from "@/lib/public/guide-counts";
import { sitemapResponse, feedResponse } from "@/lib/public/search-xml";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
test("all nine guide predicates, canonical URLs and cache invalidation mirror the visible catalog", async () => {
  const db = process.env.PGDATABASE;
  expect(db).toMatch(/^fp_scale_(1000|10000|25000|50000|100000|250000)$/);
  expect(process.env.DATABASE_URL).toBe(
    "postgresql://fp_lab@localhost:58417/" +
      db +
      "?host=" +
      process.cwd() +
      "/.scale/sock",
  );
  expect(
    await prisma.$queryRaw`select current_user as role,current_database() as db,current_setting('data_directory') as path,inet_server_addr() is null as local`,
  ).toEqual([
    { role: "fp_lab", db, path: process.cwd() + "/.scale/pg", local: true },
  ]);

  const now = new Date();
  const start = performance.now();
  const counts = await readGuideCounts(now);
  const query = performance.now() - start;
  const refStart = performance.now();
  const expected = await prisma.$transaction(
    guides.map((g) => prisma.opportunity.count({ where: guideWhere(g, now) })),
  );
  const referenceMs = performance.now() - refStart;
  expect(counts.value.map((g) => g.count)).toEqual(expected);
  const live = await liveGuides();
  expect(live).toEqual(counts.value.filter((g) => g.count >= minListings));
  const pages = await (await sitemapResponse("pages.xml")).text();
  expect(pages).not.toContain("/dashboard");
  for (const g of guides)
    expect(pages.includes("/opportunities/guides/" + g.slug + "<")).toBe(
      live.some((k) => k.slug === g.slug),
    );
  const where = studentDirectoryOpportunityWhere(now);
  const visible = await prisma.opportunity.count({ where });
  const shards = Math.ceil(visible / 10000);
  const found = new Set<string>();
  let bytes = 0;
  for (let i = 1; i <= shards; i++) {
    const response = await sitemapResponse("opportunities-" + i + ".xml");
    expect(response.status).toBe(200);
    const xml = await response.text();
    expect(Buffer.byteLength(xml)).toBeLessThan(50 * 1024 * 1024);
    bytes += Buffer.byteLength(xml);
    const links = Array.from(
      xml.matchAll(/<loc>[^<]*\/opportunities\/([^<]+)<\/loc>/g),
      (m) => m[1],
    );
    expect(links.length).toBeLessThanOrEqual(10000);
    for (const id of links) found.add(id);
  }
  expect(found.size).toBe(visible);
  // Query all IDs for the synthetic parity check only.
  const actual = await prisma.opportunity.findMany({
    where,
    select: { id: true },
  });
  expect(actual.every(({ id }) => found.has(id))).toBe(true);
  expect(
    (await sitemapResponse("opportunities-" + (shards + 1) + ".xml")).status,
  ).toBe(404);
  const feed = await (await feedResponse()).text();
  expect(feed.split("<item>").length - 1).toBe(Math.min(25, visible));
  if (db === "fp_scale_1000") {
    const old = await prisma.opportunity.findUniqueOrThrow({
      where: { id: "lab-12" },
    });
    expect(found.has(old.id)).toBe(true);
    try {
      await prisma.opportunity.update({
        where: { id: old.id },
        data: { status: "DRAFT" },
      });
      const changed = await (
        await sitemapResponse("opportunities-1.xml")
      ).text();
      expect(changed).not.toContain("/opportunities/" + old.id + "</loc>");
    } finally {
      await prisma.opportunity.update({
        where: { id: old.id },
        data: { status: old.status, updatedAt: old.updatedAt },
      });
    }
    expect(
      await (await sitemapResponse("opportunities-1.xml")).text(),
    ).toContain("/opportunities/" + old.id + "</loc>");
  }
  appendFileSync(
    ".scale/seo.jsonl",
    JSON.stringify({
      db,
      query,
      referenceMs,
      visible,
      shards,
      bytes,
      live: live.length,
    }) + "\n",
  );
  await prisma.$disconnect();
});
