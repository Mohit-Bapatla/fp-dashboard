import { describe, expect, it } from "vitest";
import {
  programHasEnded,
  programVisibleSince,
} from "@/lib/opportunities/program-end";

describe("inclusive UTC program end dates", () => {
  const day = new Date("2028-02-29T18:36:42.120Z");
  it("normalizes the UTC day without mutating the comparison time", () => {
    expect(programVisibleSince(day).toISOString()).toBe(
      "2028-02-29T00:00:00.000Z",
    );
    expect(day.toISOString()).toBe("2028-02-29T18:36:42.120Z");
  });
  it("preserves the entire final UTC day and rejects earlier calendar dates", () => {
    expect(programHasEnded(new Date("2028-02-29T00:00Z"), day)).toBe(false);
    expect(programHasEnded(new Date("2028-02-28T23:59:59.999Z"), day)).toBe(
      true,
    );
    expect(programHasEnded(day, new Date("2028-03-01T00:00Z"))).toBe(true);
    expect(programHasEnded(new Date("2028-03-15T00:00Z"), day)).toBe(false);
  });
  it("does not infer an end date for missing dates or remove a final day across timezones", () => {
    expect(programHasEnded(null, day)).toBe(false);
    expect(programHasEnded(undefined, day)).toBe(false);
    expect(programHasEnded(day, new Date("2028-02-29T18:30:00-06:00"))).toBe(
      true,
    );
  });
});
