import { describe, expect, it } from "vitest";

import {
  verificationPageHref,
  verificationPages,
  verificationQueues,
} from "@/app/dashboard/admin/opportunities/verification/pagination";

const totals = { listings: 129, sources: 102, reports: 42, runs: 14 };
const path = "/dashboard/admin/opportunities/verification";

describe("admin verification queue navigation", () => {
  it.each(verificationQueues)(
    "reaches the final %s record without skipping or repeating rows",
    (section) => {
      const first = verificationPages({}, totals)[section];
      const seen: number[] = [];
      for (let page = 1; page <= first.totalPages; page++) {
        const { total, range } = verificationPages(
          { [`${section}Page`]: String(page) },
          totals,
        )[section];
        expect(total).toBe(totals[section]);
        expect(range.take).toBe(section === "runs" ? 5 : 10);
        for (
          let index = range.skip;
          index < Math.min(total, range.skip + range.take);
          index++
        ) {
          seen.push(index);
        }
      }
      expect(seen).toEqual(
        Array.from({ length: totals[section] }, (_, index) => index),
      );
    },
  );

  it("moves one queue while preserving the other positions and target anchor", () => {
    const pages = verificationPages(
      {
        listingsPage: "12",
        sourcesPage: "9",
        reportsPage: "2",
        runsPage: "3",
      },
      totals,
    );
    expect(verificationPageHref(pages, "sources", 10)).toBe(
      path + "?listingsPage=12&sourcesPage=10&reportsPage=2&runsPage=3#sources",
    );
    expect(verificationPageHref(pages, "reports", 1)).toBe(
      path + "?listingsPage=12&sourcesPage=9&runsPage=3#reports",
    );
    expect(verificationPageHref(verificationPages({}, totals), "runs", 1)).toBe(
      path + "#runs",
    );
  });

  it("limits offsets to valid pages when a decision removes the final record", () => {
    const pages = verificationPages(
      {
        listingsPage: "13",
        sourcesPage: "11",
        reportsPage: "999999999",
        runsPage: "6",
      },
      { listings: 120, sources: 0, reports: 9, runs: 6 },
    );
    expect(pages.listings.range).toEqual({ skip: 110, take: 10 });
    expect(pages.sources).toMatchObject({
      page: 1,
      total: 0,
      totalPages: 1,
      range: { skip: 0 },
    });
    expect(pages.reports.page).toBe(1);
    expect(pages.runs.range).toEqual({ skip: 5, take: 5 });
  });

  it("ignores repeated or malformed values and never forwards unrelated query fields", () => {
    const params = {
      listingsPage: ["3", "9"],
      sourcesPage: "4.5",
      reportsPage: "7#other",
      runsPage: "999999999999999999999999",
      visibility: "STUDENT_PRIVATE",
      page: "8",
    };
    const pages = verificationPages(params, totals);
    expect(pages).toEqual(verificationPages({}, totals));
    expect(verificationPageHref(pages, "listings", 2)).toBe(
      path + "?listingsPage=2#listings",
    );
  });
});
