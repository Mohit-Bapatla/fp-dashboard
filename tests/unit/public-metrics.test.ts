import { describe, expect, it } from "vitest";
import { sanitizePublicMetric } from "@/lib/monitoring/public-metrics";

const origin = "https://futurephysicians.org";

describe("public performance and analytics", () => {
  it.each([
    "/dashboard/admin/users/record",
    "/sign-in?redirect_url=%2Fdashboard",
    "/sign-up/verify-email-address",
    "/data-deletion",
    "/api/health",
    "/opportunities/private-or-unknown-id",
    "//other.example/students",
    "https://[invalid",
  ])("drops private or unrecognized URLs (%s)", (url) => {
    expect(sanitizePublicMetric({ url }, origin)).toBeNull();
  });
  it("excludes queries, fragments and original route parameters from vitals", () => {
    expect(
      sanitizePublicMetric(
        {
          type: "vital",
          route: "/opportunities?q=clinic",
          url: origin + "/opportunities?q=clinic#results",
        },
        origin,
      ),
    ).toEqual({
      type: "vital",
      route: "/opportunities",
      url: origin + "/opportunities",
    });
  });
  it("keeps public analytics for the program guide", () => {
    expect(
      sanitizePublicMetric(
        { type: "pageview", url: "/programs#directory" },
        origin,
      ),
    ).toEqual({ type: "pageview", url: origin + "/programs" });
  });
});
