import { describe, expect, it, vi } from "vitest";
import { parseDirectorySearch, searchSql } from "@/lib/public/directory-search";
import { directoryWhereSql } from "@/lib/public/directory-sql";
import {
  getDirectoryFilters,
  directoryParams,
} from "@/lib/student/opportunity-filters";
import { GET } from "@/app/api/opportunities/filters/route";

vi.mock("@/lib/db/prisma", () => ({ prisma: {} }));

describe("directory query interpretation", () => {
  it("separates paid and geography requirements from lexical terms", () => {
    const plan = parseDirectorySearch(
      "Paid summer medical internships in Texas",
    );
    expect(plan.compensation).toEqual([["paid"]]);
    expect(plan.regions).toEqual([{ code: "tx", name: "texas" }]);
    expect(plan.terms.join(" ")).toMatch(/summer.*medical.*internship/);
    expect(parseDirectorySearch("paid in TX").regions).toEqual(plan.regions);
    expect(parseDirectorySearch("in Washington DC").regions[0].code).toBe("dc");
    expect(parseDirectorySearch("paid or stipended").compensation[0]).toContain(
      "stipend",
    );
    expect(parseDirectorySearch("unpaid").compensation).toEqual([["unpaid"]]);
    expect(parseDirectorySearch("no fee").compensation).toEqual([["free"]]);
  });

  it("requires known grade and age data for explicit eligibility searches", () => {
    const school = parseDirectorySearch("High school neuroscience research");
    expect(school.gradeGroups).toEqual([["HS_9", "HS_10", "HS_11", "HS_12"]]);
    const age = parseDirectorySearch("Hospital volunteering for 15-year-olds");
    expect(age.age).toBe(15);
    expect(searchSql(age).text).toContain(
      'o."minimumAge" IS NOT NULL OR o."maximumAge" IS NOT NULL',
    );
    expect(parseDirectorySearch("high school seniors").gradeGroups).toEqual([
      ["HS_12"],
    ]);
    expect(parseDirectorySearch("college freshman").gradeGroups).toEqual([
      ["COLLEGE_1"],
    ]);
    expect(parseDirectorySearch("11th grade").gradeGroups).toEqual([["HS_11"]]);
    expect(parseDirectorySearch("medical students").gradeGroups).toEqual([
      ["MEDICAL"],
    ]);
  });

  it("keeps remote, hybrid and unknown formats distinct", () => {
    const plan = parseDirectorySearch("Remote computational biology research");
    expect(plan.formats[0]).toEqual([
      "remote",
      "online",
      "virtual",
      "fully remote",
    ]);
    expect(plan.terms.join(" ")).toMatch(/computational.*biology.*research/);
    expect(parseDirectorySearch("virtual reality").formats).toEqual([]);
    expect(parseDirectorySearch("not remote").invalid).toBe(true);
  });

  it.each([
    ["neuroscince", "neuroscience"],
    ["cardioloyg", "cardiology"],
    ["nurs", "nurs:*"],
    ["ICU", "intensive <-> care"],
    ["montreal", "montréal"],
    ["PA", "pennsylvania"],
    ["東京", "東京"],
  ])("expands %s using bounded search vocabulary", (term, expected) => {
    expect(parseDirectorySearch(term).terms.join(" ")).toContain(expected);
  });

  it("binds values and limits malformed or excessive search patterns", () => {
    const text = "Chicago') OR TRUE --";
    const query = directoryWhereSql({ q: text, location: "_%" }, new Date(0));
    expect(query.text).not.toContain(text);
    expect(query.text).not.toContain("_%");
    expect(query.values).toContain("_%");
    expect(query.text).not.toContain("ILIKE");
    for (const q of [
      "%",
      "%_!",
      "***",
      "medical\0",
      "not paid",
      "age 14 age 18",
      Array.from({ length: 20 }, (_, i) => "x" + i).join(" "),
    ]) {
      expect(searchSql(parseDirectorySearch(q)).text).toBe("FALSE");
    }
    expect(
      parseDirectorySearch("a".repeat(10000)).terms[0].length,
    ).toBeLessThan(260);
  });

  it("keeps selected public sort, high-cardinality and zero-match requirements in links", () => {
    const filters = getDirectoryFilters(
      {
        location: "Rare town",
        paidStatus: "Paid",
        remoteType: "Remote",
        sort: "relevance",
        q: "research",
      },
      {
        locations: [],
        paidStatuses: [],
        remoteTypes: [],
        specialties: [],
        searchable: ["location"],
      },
      "public",
    );
    const query = directoryParams(filters, 3, "public");
    expect(Object.fromEntries(query)).toEqual({
      location: "Rare town",
      paidStatus: "Paid",
      remoteType: "Remote",
      sort: "relevance",
      q: "research",
      page: "3",
    });
  });

  it.each(["unknown", "__proto__", "constructor", "location%20OR%20true"])(
    "rejects an invalid suggestion field %s before opening the database",
    async (field) => {
      const result = await GET(
        new Request(
          "https://example.invalid/api/opportunities/filters?field=" +
            field +
            "&q=test",
        ),
      );
      expect(result.status).toBe(400);
      expect(result.headers.get("Cache-Control")).toContain("no-store");
    },
  );
});
