import assert from "node:assert/strict";
import { prisma } from "@/lib/db/prisma";
import { getRecommendedOpportunities } from "@/lib/matching/recommendations";
import { getPublicOpportunityPage } from "@/lib/public/opportunities";
import { getStudentDirectoryPage } from "@/lib/student/directory-page";
import { discoverViewer, prepareDiscover } from "@/lib/student/discover-page";
import { getDirectoryFilters } from "@/lib/student/opportunity-filters";
import { getStudentSavedPage } from "@/lib/student/saved-page";
import { benchmarkMatch } from "./match-lab";

benchmarkMatch("after", ({ profile }) => {
  const options = {
    locations: [],
    paidStatuses: [],
    remoteTypes: [],
    specialties: [],
  };
  const filters = getDirectoryFilters({ sort: "best-fit" }, options, "student");
  let cursor: string | undefined;
  return {
    async recommendations() {
      const items = await getRecommendedOpportunities(profile.id);
      assert(items.length <= 6);
      return { items, count: items.length };
    },
    async publicEligible() {
      const { opportunities: items, totalCount: count } =
        await getPublicOpportunityPage(
          {},
          { student: profile, category: "STRONG_MATCH" },
        );
      assert(items.length <= 12);
      return { items, count };
    },
    async bestFit() {
      const { listings: items, totalCount: count } =
        await getStudentDirectoryPage({
          profile,
          filters,
          requestedPage: 1,
        });
      assert(items.length <= 12);
      return { items, count };
    },
    async swipe() {
      const service = await prepareDiscover(profile, new URLSearchParams());
      const initial = await service.page();
      assert(initial.rows.length <= 16);
      return {
        items: initial.rows,
        count: initial.total,
        payload: {
          initial,
          options: service.options,
          viewer: discoverViewer("clerk-lab-2", profile.id),
          initialQuery: "",
        },
      };
    },
    async swipeNext() {
      const service = await prepareDiscover(profile, new URLSearchParams());
      // Only sample 0 includes cursor creation. Steady samples reuse it.
      cursor ??= (await service.page()).next?.cursor;
      assert(cursor);
      const batch = await service.next(cursor);
      assert(batch && batch.rows.length <= 16);
      return { items: batch.rows, count: batch.rows.length, payload: batch };
    },
    async saved() {
      const { items, totalCount: count } = await getStudentSavedPage(
        profile.id,
        1,
      );
      assert(items.length <= 20);
      return { items, count };
    },
  };
}).finally(() => prisma.$disconnect());
