import { liveGuides } from "@/lib/public/guide-counts";
import { prisma } from "@/lib/db/prisma";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { siteConfig } from "@/lib/site-config";
import { publicRoutes } from "@/lib/public/routes";
import { discoveryPaths } from "@/lib/discovery";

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
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n' + body, {
    headers: {
      "Content-Type":
        (rss ? "application/rss+xml" : "application/xml") + "; charset=utf-8",
      "Cache-Control":
        "public, max-age=0, s-maxage=300, stale-while-revalidate=60",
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
export async function sitemapResponse(part?: string) {
  const absent = () => new Response("Not found", { status: 404 });
  if (
    part !== undefined &&
    !/^(pages|opportunities-[1-9]\d{0,4})\.xml$/.test(part)
  )
    return absent();
  try {
    const where = studentDirectoryOpportunityWhere();
    const count = await prisma.opportunity.count({ where });
    const chunks = Math.ceil(count / size);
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
      const rows = await prisma.opportunity.findMany({
        where,
        select: { id: true, updatedAt: true },
        orderBy: { id: "asc" },
        take: size,
        skip: index * size,
      });
      for (const row of rows)
        entries.push(
          location(
            "/opportunities/" + encodeURIComponent(row.id),
            row.updatedAt,
          ),
        );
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
