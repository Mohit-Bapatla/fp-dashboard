import { describe, expect, it } from "vitest";
import {
  listingErrorPath,
  listingResultPath,
  listingReturnPath,
} from "@/app/dashboard/listing-feedback";
import {
  buildPageHref,
  getPageParam,
  getPagination,
  getSearchTerm,
} from "@/lib/pagination";

describe("directory query parameters", () => {
  it("keeps two independent queue pages with an optional section anchor", () => {
    const params = { q: "health & care", page: "4", partnerPage: "3" };
    const options = {
      pathname: "/dashboard/admin/moderation",
      searchParams: params,
      pageKey: "partnerPage",
      anchor: "partners",
    };
    expect(buildPageHref({ ...options, page: 1 })).toBe(
      "/dashboard/admin/moderation?q=health+%26+care&page=4#partners",
    );
    expect(buildPageHref({ ...options, page: 5 })).toBe(
      "/dashboard/admin/moderation?q=health+%26+care&page=4&partnerPage=5#partners",
    );
    expect(params.partnerPage).toBe("3");
  });
  it("uses a single trimmed search value even with repeated query parameters", () => {
    expect(getSearchTerm(undefined)).toBe("");
    expect(getSearchTerm([])).toBe("");
    expect(getSearchTerm([" health & science ", "other"])).toBe(
      "health & science",
    );
    expect(getSearchTerm("  ")).toBe("");
    expect(getPageParam(["3", "5"])).toBe(3);
  });
  it.each(["3abc", "-7", "0", "1e9", "4.8", "", "107374184", "9".repeat(300)])(
    "rejects invalid page %s",
    (raw) => {
      expect(getPageParam(raw)).toBe(1);
    },
  );
  it("checks the actual page size before building a database offset", () => {
    expect(getPageParam("107374183")).toBe(107374183);
    expect(getPagination(107374183, 20).skip).toBe(2147483640);
    expect(getPagination(107374183, 21)).toEqual({
      page: 1,
      pageSize: 21,
      skip: 0,
      take: 21,
    });
    expect(getPagination(NaN).skip).toBe(0);
  });
  it("keeps approved filters and page without previous action results", () => {
    const pathname = "/dashboard/admin/partners";
    const searchParams = { q: "Health & Wellness +", status: "PARTNERED" };
    const result = buildPageHref({ pathname, searchParams, page: 3 });
    expect(
      listingReturnPath(
        result + "&linkError=missing-fields&q=other#after",
        pathname,
        ["q", "status"],
      ),
    ).toBe(result);
    const changed = listingResultPath(result, "partnerLinked", "1");
    const url = new URL(changed, "https://example.org");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      ...searchParams,
      page: "3",
      partnerLinked: "1",
    });
    expect(
      buildPageHref({ pathname, searchParams: { page: "2" }, page: 1 }),
    ).toBe(pathname);
  });
  it("replaces an existing action error, preserving the hash and a literal plus sign", () => {
    const result = listingErrorPath(
      "/dashboard/admin/applications?q=a%2Bb&page=2&error=previous#current",
      "Review & confirm",
    );
    const url = new URL(result, "https://example.org");
    expect(url.searchParams.getAll("error")).toEqual(["Review & confirm"]);
    expect(url.searchParams.get("q")).toBe("a+b");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.hash).toBe("#current");
  });
  it("accepts only the original internal queue as a form return target", () => {
    const route = "/dashboard/admin/users";
    for (const value of [
      "",
      "/dashboard/admin/users-old?page=2",
      "/dashboard/admin/users/../partners",
      "https://example.org/elsewhere",
    ]) {
      expect(listingReturnPath(value, route, ["q"])).toBe(route);
    }
  });
});
