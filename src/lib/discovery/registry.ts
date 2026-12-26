import type { GradeLevelCode, OpportunityType } from "@/generated/prisma/enums";
import registry from "./LANDING_PAGE_REGISTRY.json";
import { siteConfig } from "@/lib/site-config";

interface Filter {
  location?: { code: string; name: string };
  grade?: string;
  type?: string;
  mode?: string;
  pay?: string;
}

export interface Collection {
  slug: string;
  title: string;
  query: Filter;
  context: string;
  ask: string;
  guide: string;
  minListings: number;
  minHosts: number;
  relatedSearches: string[];
  reviewed: string;
}
export const collections: Collection[] = registry;

export type Candidate = {
  id: string;
  organizationId: string;
  type: OpportunityType;
  state: string | null;
  country: string | null;
  remoteType: string | null;
  paidStatus: string | null;
  acceptedGradeLevels: GradeLevelCode[];
};

export function matches(
  row: Candidate,
  { location, grade, type, mode, pay }: Filter,
) {
  if (
    location &&
    (!["In person", "Hybrid"].includes(row.remoteType ?? "") ||
      !["USA", "United States"].includes(row.country ?? "") ||
      ![location.code, location.name].includes(row.state ?? ""))
  )
    return false;
  if (
    grade &&
    !row.acceptedGradeLevels.some(
      (code) => code === grade || code.startsWith(grade + "_"),
    )
  )
    return false;
  return (
    (!type || row.type === type) &&
    (!mode || row.remoteType === mode) &&
    (!pay || row.paidStatus === pay)
  );
}

// Jaccard similarity catches nearly identical inventories, not narrow subsets of a broad subject.
export function evaluate(rows: Candidate[], pool = collections) {
  const groups = pool.map((page) => rows.filter((r) => matches(r, page.query)));
  const ids = groups.map((group) => new Set(group.map((r) => r.id)));
  const hosts = groups.map(
    (group) => new Set(group.map((r) => r.organizationId)).size,
  );
  const overlaps = ids.map((group) =>
    ids.map((other) => {
      let n = 0;
      for (const id of group) if (other.has(id)) n++;
      return n;
    }),
  );
  return rankCollections(pool, hosts, overlaps);
}

export function rankCollections(
  pool: Collection[],
  hostCounts: number[],
  overlaps: number[][],
) {
  const active: Array<{
    page: Collection;
    count: number;
    hosts: number;
    related: string[];
    canonical: string;
  }> = [];
  const suppressed: Array<{ slug: string; reason: string }> = [];
  for (const [i, page] of pool.entries()) {
    const count = overlaps[i][i],
      hosts = hostCounts[i];
    if (count < page.minListings || hosts < page.minHosts) {
      suppressed.push({ slug: page.slug, reason: "inventory" });
      continue;
    }
    const duplicate = active.find((old) => {
      if (
        old.page.title.toLowerCase() === page.title.toLowerCase() ||
        old.page.slug === page.slug
      )
        return true;
      if (Math.min(old.count, count) < 0.8 * Math.max(old.count, count))
        return false;
      const shared = overlaps[i][pool.indexOf(old.page)];
      return shared >= 0.8 * (count + old.count - shared);
    });
    if (duplicate) {
      suppressed.push({
        slug: page.slug,
        reason: "overlap: " + duplicate.page.slug,
      });
      continue;
    }
    active.push({
      page,
      count,
      hosts,
      related: [],
      canonical: siteConfig.url + "/explore/" + page.slug,
    });
  }
  for (const entry of active) {
    entry.related = active
      .filter((other) => entry !== other && !other.page.query.location)
      .map((other) => {
        const n = overlaps[pool.indexOf(entry.page)][pool.indexOf(other.page)];
        return {
          slug: other.page.slug,
          score: n / (entry.count + other.count - n),
        };
      })
      .filter((pair) => pair.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((pair) => pair.slug);
  }
  return { active, suppressed };
}
