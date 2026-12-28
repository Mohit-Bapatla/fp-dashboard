import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/opportunities/locations/route";
import { parseMapQuery } from "@/lib/public/location-map";
import { states } from "@/components/opportunities/location-options";

const mock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db/prisma", () => ({ prisma: { $queryRaw: mock } }));

const endpoint = "https://example.test/api/opportunities/locations";
beforeEach(() => mock.mockReset());

describe("Public map choices", () => {
  it("accepts each mapped region and keeps a non-state option", () => {
    for (const region of ["", "other", ...states.map(([code]) => code)]) {
      expect(
        parseMapQuery(new URLSearchParams({ region, q: "  Station  " })),
      ).toEqual({ region, term: "Station" });
    }
  });

  it.each([
    "region=ZZ",
    "region=__proto__",
    "region=TX&region=CA",
    "q=one&q=two",
    "q=%00",
    "q=" + "a".repeat(257),
  ])("rejects invalid inputs without database work (%s)", async (query) => {
    const response = await GET(new Request(endpoint + "?" + query));
    expect(response.status).toBe(400);
    expect(mock).not.toHaveBeenCalled();
  });

  it("returns all-region counts and a bounded choice list without its cache deadline", async () => {
    const values = {
      counts: { TX: 71, CA: 11 },
      locations: ["Austin, TX"],
      total: 1,
    };
    mock.mockResolvedValue([{ ...values, nextDeadline: new Date() }]);
    const response = await GET(new Request(endpoint + "?region=TX&q=Austin"));
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
    expect(await response.json()).toEqual(values);
    expect(mock).toHaveBeenCalledTimes(1);
    const [parts, ...bindings] = mock.mock.calls[0];
    const sql = parts
      .map(
        (part: string, index: number) => part + (bindings[index]?.sql ?? "?"),
      )
      .join("");
    expect(sql).toContain("PUBLISHED");
    expect(sql).toContain("PUBLIC_DIRECTORY");
    expect(sql).toContain("isSystemPlaceholder");
    expect(sql).toContain("endsAt");
    expect(sql).not.toContain("Austin");
    const boundValues = bindings.flatMap((b) => b?.values ?? b);
    expect(boundValues).toEqual(expect.arrayContaining(["Austin", "TX", 64]));
  });
});
