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
  const active: Array<{
    page: Collection;
    ids: Set<string>;
    hosts: number;
    related: string[];
    canonical: string;
  }> = [];
  const suppressed: Array<{ slug: string; reason: string }> = [];
  for (const page of pool) {
    const subset = rows.filter((r) => matches(r, page.query));
    const ids = new Set(subset.map((r) => r.id));
    const hosts = new Set(subset.map((r) => r.organizationId)).size;
    if (ids.size < page.minListings || hosts < page.minHosts) {
      suppressed.push({ slug: page.slug, reason: "inventory" });
      continue;
    }
    const duplicate = active.find((old) => {
      if (
        old.page.title.toLowerCase() === page.title.toLowerCase() ||
        old.page.slug === page.slug
      )
        return true;
      if (
        Math.min(old.ids.size, ids.size) <
        0.8 * Math.max(old.ids.size, ids.size)
      )
        return false;
      let shared = 0;
      for (const id of ids) if (old.ids.has(id)) shared++;
      return shared >= 0.8 * (ids.size + old.ids.size - shared);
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
      ids,
      hosts,
      related: [],
      canonical: siteConfig.url + "/explore/" + page.slug,
    });
  }
  for (const entry of active) {
    entry.related = active
      .filter((other) => entry !== other && !other.page.query.location)
      .map((other) => {
        let n = 0;
        for (const id of entry.ids) if (other.ids.has(id)) n++;
        return {
          slug: other.page.slug,
          score: n / (entry.ids.size + other.ids.size - n),
        };
      })
      .filter((pair) => pair.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((pair) => pair.slug);
  }
  return { active, suppressed };
}
