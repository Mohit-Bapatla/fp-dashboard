import { describe, it, expect, vi } from "vitest";
import { approvedAddresses } from "@/lib/jobs/discover-sources";
import {
  discoverSignals,
  verifyOpportunityUrl,
} from "@/lib/opportunities/url-verifier";
const now = new Date("2026-12-20");
const url = "https://school.edu/health";
const resolve = async () => [{ address: "203.0.113.10", family: 4 as const }];
describe("Discover source policy", () => {
  it("accepts only exact, dated public HTTPS approvals", () => {
    expect(
      approvedAddresses(
        [
          "2026-12-01|" + url,
          "2027-01-01|" + url,
          "2027-01-01|" + url,
          "2027-02-01|" + url + "2",
          "2027-01-01|" + url + "?name=x",
          "2027-01-01|http://school.edu/",
        ].join(" "),
        now,
      ),
    ).toEqual([url]);
  });
  it("rejects a manual-only domain before DNS", async () => {
    const dns = vi.fn(resolve);
    expect(
      (
        await verifyOpportunityUrl(
          "https://students-residents.aamc.org/event",
          null,
          { resolve: dns },
        )
      ).status,
    ).toBe("BLOCKED");
    expect(dns).not.toHaveBeenCalled();
  });
  it("scheduled probes never follow redirects or immediately retry", async () => {
    const request = vi.fn().mockResolvedValue({
      statusCode: 302,
      location: "https://school.edu/login",
    });
    const result = await verifyOpportunityUrl(url, null, {
      scheduled: true,
      request,
      resolve,
    });
    expect(result.errorCode).toBe("REDIRECT_REVIEW");
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("extracts source signals from page text and links only", () => {
    const url = new URL("https://health.example.edu/programs");
    const fixture = (html: string) =>
      discoverSignals(url, new TextEncoder().encode(html));
    const visible = '<p>Eligibility details.</p><a href="/summer">Summer</a>';
    expect(
      fixture(
        '<script type="application/json">{"label":"Tuition details"}</script>' +
          '<template><a href="/internship">Draft</a></template>' +
          visible,
      ),
    ).toEqual(fixture(visible));
    expect(fixture(visible).leads).toEqual(["/summer"]);
  });

  it("limits new leads to same-site paths and skips unchanged content", async () => {
    const request = async () => ({
      statusCode: 200,
      location: undefined,
      body: new TextEncoder().encode(
        'Stipend is $20. Eligibility age 18. <a href="/summer">a</a><a href="https://foo.edu/summer">b</a><a href="/summer?token=x">c</a>',
      ),
    });
    const settings = { resolve, request, scheduled: true };
    const first = await verifyOpportunityUrl(url, null, settings);
    expect(first.findings?.leads).toEqual(["/summer"]);
    expect(
      (await verifyOpportunityUrl(url, first.contentHash, settings)).findings,
    ).toBeUndefined();
  });
});
