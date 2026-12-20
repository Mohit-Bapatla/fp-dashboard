import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { guides, guideWhere, minListings } from "./guides";

// Only non-personalized counts are cached. Every listing receives a fresh visibility check.
export const liveGuides = unstable_cache(
  async () => {
    const now = new Date();
    const counts = await prisma.$transaction(
      guides.map((g) =>
        prisma.opportunity.count({ where: guideWhere(g, now) }),
      ),
    );
    return guides
      .map((guide, i) => ({ ...guide, count: counts[i] }))
      .filter((g) => g.count >= minListings);
  },
  ["public-guide-counts-v1"],
  { revalidate: 600 },
);
