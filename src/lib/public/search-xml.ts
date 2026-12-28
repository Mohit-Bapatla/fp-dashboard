import { prisma } from "@/lib/db/prisma";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { siteConfig } from "@/lib/site-config";
import { publicRoutes } from "@/lib/public/routes";
import { discoveryPaths } from "@/lib/discovery";

import { liveGuides } from "./guide-counts";
import { publicCatalogCache } from "./catalog-cache";

const base = siteConfig.url;
const size = 10000;
const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};
export function xml(value: string) {
  return value
    .replace(
      /[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,
      "",
    )
    .replace(/[&<>"']/g, (c) => entities[c]);
}
function response(body: string, rss = false) {
  // Reject a pathological identifier rather than serving a truncated sitemap.
  if (Buffer.byteLength(body) > 50 * 1024 * 1024 - 128) return unavailable();
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n' + body, {
    headers: {
      "Content-Type":
        (rss ? "application/rss+xml" : "application/xml") + "; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
function unavailable() {
  return new Response("Temporarily unavailable", {
    status: 503,
    headers: { "Cache-Control": "no-store", "Retry-After": "300" },
  });
}
function location(path: string, date?: Date | null) {
  return (
    "<url><loc>" +
    xml(base + path) +
    "</loc>" +
    (date ? "<lastmod>" + date.toISOString() + "</lastmod>" : "") +
    "</url>"
  );
}
const ns = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
// Expiry before a segment changes its offset. Every cached segment therefore
// observes the earliest deadline in the whole public directory.
const sitemapSize = publicCatalogCache(async (now) => {
  const { _count, _min } = await prisma.opportunity.aggregate({
    where: studentDirectoryOpportunityWhere(now),
    _count: { _all: true },
    _min: { deadline: true },
  });
  return {
    value: { count: _count._all, deadline: _min.deadline },
    nextDeadline: _min.deadline,
  };
});

function segmentReader(index: number) {
  return publicCatalogCache(async (now) => {
    const { deadline } = await sitemapSize();
    const rows = await prisma.opportunity.findMany({
      where: studentDirectoryOpportunityWhere(now),
      select: { id: true, updatedAt: true },
      orderBy: { id: "asc" },
      take: size,
      skip: index * size,
    });
    const entries = rows.map((row) => {
      const path = "/opportunities/" + encodeURIComponent(row.id);
      if ((base + path).length >= 2048) throw new Error("Sitemap URL too long");
      return location(path, row.updatedAt);
    });
    return { value: entries.join("\n"), nextDeadline: deadline };
  });
}
// Keep only two recent public shards per warm process. No query-string or
// visitor-controlled fields influence a segment beyond its checked page index.
const segments = new Map<number, ReturnType<typeof segmentReader>>();
function readSegment(index: number) {
  const read = segments.get(index) ?? segmentReader(index);
  segments.delete(index);
  if (segments.size >= 2) segments.delete(segments.keys().next().value!);
  segments.set(index, read);
  return read();
}

export async function sitemapResponse(part?: string) {
  const absent = () => new Response("Not found", { status: 404 });
  if (
    part !== undefined &&
    !/^(pages|opportunities-[1-9]\d{0,4})\.xml$/.test(part)
  )
    return absent();
  try {
    const chunks =
      part === "pages.xml" ? 0 : Math.ceil((await sitemapSize()).count / size);
    if (!part && chunks > 1) {
      const parts = [
        "pages",
        ...Array.from({ length: chunks }, (_, i) => "opportunities-" + (i + 1)),
      ];
      return response(
        `<sitemapindex ${ns}>` +
          parts
            .map(
              (s) =>
                "<sitemap><loc>" +
                base +
                "/sitemaps/" +
                s +
                ".xml</loc></sitemap>",
            )
            .join("") +
          "</sitemapindex>",
      );
    }
    const entries: string[] = [];
    if (!part || part === "pages.xml") {
      for (const path of new Set([
        ...publicRoutes,
        ...(await discoveryPaths()),
        ...(await liveGuides()).map((g) => "/opportunities/guides/" + g.slug),
      ]))
        entries.push(location(path === "/" ? "" : path));
    }
    if (part !== "pages.xml") {
      const index = part ? Number(part.split("-")[1].split(".")[0]) - 1 : 0;
      if (part && index >= chunks) return absent();
      entries.push(await readSegment(index));
    }
    return response(`<urlset ${ns}>\n` + entries.join("\n") + "</urlset>");
  } catch {
    return unavailable();
  }
}
export async function feedResponse() {
  try {
    const rows = await prisma.opportunity.findMany({
      where: studentDirectoryOpportunityWhere(),
      orderBy: [
        { publishedAt: { sort: "desc", nulls: "last" } },
        { id: "asc" },
      ],
      take: 25,
      select: {
        id: true,
        title: true,
        type: true,
        updatedAt: true,
        shortDescription: true,
        publishedAt: true,
        organization: { select: { name: true } },
      },
    });
    const items = rows.map((row) => {
      const url = xml(base + "/opportunities/" + encodeURIComponent(row.id));
      // Feed descriptions are interpreted as HTML by many readers. Encode twice.
      return `<item><title>${xml(row.title)}</title><link>${url}</link><guid>${url}</guid><category>${xml(row.type.replaceAll("_", " ").toLowerCase())}</category><atom:updated>${row.updatedAt.toISOString()}</atom:updated><description>${xml(xml([row.organization.name, row.shortDescription].filter(Boolean).join(" — ")))}</description>${row.publishedAt ? "<pubDate>" + row.publishedAt.toUTCString() + "</pubDate>" : ""}</item>`;
    });
    return response(
      `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Future Physicians opportunities</title><link>${base}/opportunities</link><atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml"/><description>Recently published healthcare opportunities for students. Check eligibility and dates with the host.</description><language>en</language>${items.join("\n")}</channel></rss>`,
      true,
    );
  } catch {
    return unavailable();
  }
}
