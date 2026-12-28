import { describe, it, expect, vi, afterEach } from "vitest";
import { publicCatalogCache } from "@/lib/public/catalog-cache";
const db = vi.hoisted(() => ({ $queryRaw: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({ prisma: db }));
afterEach(() => {
  vi.useRealTimers();
  db.$queryRaw.mockReset();
});
describe("public aggregate freshness", () => {
  it("shares simultaneous aggregate reads, then expires on first deadline or transaction change", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-13T12:00:00Z"));
    db.$queryRaw.mockResolvedValue([{ revision: BigInt(2) }]);
    let count = 0;
    const load = publicCatalogCache(async (now) => ({
      value: ++count,
      nextDeadline: new Date(now.getTime() + 2000),
    }));
    expect(await Promise.all([load(), load(), load()])).toEqual([1, 1, 1]);
    vi.advanceTimersByTime(1999);
    expect(await load()).toBe(1);
    vi.advanceTimersByTime(1);
    expect(await load()).toBe(2);
    db.$queryRaw.mockResolvedValue([{ revision: BigInt(3) }]);
    expect(await load()).toBe(3);
    db.$queryRaw.mockRejectedValue(new Error("offline"));
    await expect(load()).rejects.toThrow("offline");
  });
  it("refreshes at the next UTC day even with no published deadlines", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-31T23:59:59.500Z"));
    db.$queryRaw.mockResolvedValue([{ revision: BigInt(2) }]);
    let count = 0;
    const read = publicCatalogCache(async () => ({
      value: ++count,
      nextDeadline: null,
    }));
    expect(await read()).toBe(1);
    vi.advanceTimersByTime(499);
    expect(await read()).toBe(1);
    vi.advanceTimersByTime(1);
    expect(await read()).toBe(2);
  });
  it("does not cache errors, reuse another aggregate or accept missing revision rows", async () => {
    db.$queryRaw.mockResolvedValue([{ revision: BigInt(0) }]);
    let tries = 0;
    const read = publicCatalogCache(async () => {
      if (!tries++) throw Error("lost connection");
      return { value: 9, nextDeadline: null };
    });
    await expect(read()).rejects.toThrow("lost connection");
    expect(await read()).toBe(9);
    expect(
      await publicCatalogCache(async () => ({
        value: 4,
        nextDeadline: null,
      }))(),
    ).toBe(4);
    db.$queryRaw.mockResolvedValue([]);
    await expect(read()).rejects.toThrow("Missing public catalog revision");
  });
});
