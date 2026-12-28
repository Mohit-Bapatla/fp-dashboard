import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Greenhouse } from "@/components/campus/greenhouse";
import { getRevenue } from "@/lib/revenue-config";
import { revenueProgress } from "@/lib/revenue";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const now = new Date("2026-12-23T01:00:00Z");
const approved = {
  totalCents: 1736068,
  verifiedOn: "2026-12-14",
  goalCents: 5000000,
  deadline: "2027-08-31",
};

describe("Public greenhouse revenue", () => {
  it("keeps the approved dated snapshot and exact target", () => {
    expect(getRevenue("", now)).toMatchObject({
      ...approved,
      goalLabel: "$50,000 goal by August 2027",
      amount: "$17,360.68",
      status: "$32,639.32 remaining",
      funded: "34.7% funded",
      remainingCents: 3263932,
    });
  });

  it.each([
    [0, "0%", 0],
    [1, "<0.1%", 0],
    [100, "<0.1%", 0],
    [1000000, "20%", 1],
    [2500000, "50%", 2],
    [4999999, ">99.9%", 4],
    [5000000, "100%", 5],
    [5000001, ">100%", 5],
    [5500000, "110%", 5],
  ] as const)(
    "limits visual progress and unlocks milestones for %i cents",
    (totalCents, percentage, lit) => {
      const data = revenueProgress({ ...approved, totalCents }, now)!;
      expect(data.funded).toBe(percentage + " funded");
      expect(data.fill).toBe(Math.min(1, totalCents / 5000000));
      expect(data.remainingCents).toBe(Math.max(0, 5000000 - totalCents));
      expect(data.milestones.filter((m) => m.reached)).toHaveLength(lit);
      if (totalCents > 5000000) expect(data.status).toBe("Goal exceeded");
      if (totalCents === 5000000) expect(data.status).toBe("Goal reached");
    },
  );

  it("uses the end of August 31 in Chicago", () => {
    expect(
      revenueProgress(approved, new Date("2027-09-01T04:59:59Z"))?.ended,
    ).toBe(false);
    const after = revenueProgress(approved, new Date("2027-09-01T05:00:00Z"))!;
    expect(after.ended).toBe(true);
    expect(after.status).not.toContain("remaining");
    expect(after.deadlineLabel).toBe("August 31, 2027");
  });

  it("allows reviewed corrections and rejects unsafe, unverified and inconsistent inputs", () => {
    const data = { ...approved, totalCents: 1500000, verifiedOn: "2026-12-21" };
    expect(getRevenue(JSON.stringify(data), now)?.amount).toBe("$15,000.00");
    for (const patch of [
      { totalCents: -1 },
      { totalCents: 0.6 },
      { totalCents: "42" },
      { totalCents: Number.MAX_SAFE_INTEGER + 1 },
      { verifiedOn: "2026-12-23" },
      { verifiedOn: "2026-02-30" },
      { verifiedOn: "2026-10-01" },
      { goalCents: 0 },
      { deadline: "2026-12-02" },
    ]) {
      expect(
        getRevenue(JSON.stringify({ ...data, ...patch }), now),
      ).toMatchObject(approved);
    }
    expect(getRevenue("not-json", now)).toMatchObject(approved);
    expect(getRevenue("", new Date("2026-12-01T00:00:00Z"))).toBeNull();
  });

  it("renders the final value and stable accessible semantics before hydration", () => {
    const html = renderToStaticMarkup(
      <Greenhouse revenue={getRevenue("", now)} />,
    );
    expect(html).toContain("Total revenue");
    expect(html).toContain('aria-valuenow="17360.68"');
    expect(html).toContain('aria-valuemax="50000"');
    expect(html).toContain(
      'aria-valuetext="$17,360.68 of $50,000, 34.7% funded',
    );
    expect(html).not.toMatch(/HCB|aria-live/);
    const surplus = renderToStaticMarkup(
      <Greenhouse
        revenue={revenueProgress({ ...approved, totalCents: 5100000 }, now)}
      />,
    );
    expect(surplus).toContain('aria-valuenow="50000"');
    expect(surplus).toContain("$51,000.00");
    const missing = renderToStaticMarkup(<Greenhouse revenue={null} />);
    expect(missing).toContain("currently unavailable");
    expect(missing).not.toMatch(/\$0|progressbar/);
  });
});
