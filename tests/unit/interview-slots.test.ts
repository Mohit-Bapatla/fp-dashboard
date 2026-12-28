import { afterEach, describe, expect, it, vi } from "vitest";
import { localInstants, resolveSlot } from "@/lib/interviews/local-slots";

const slot = {
  start: "2027-02-16T09:00",
  end: "2027-02-16T09:30",
  startChoice: "",
  endChoice: "",
};
describe("partner interview options", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("round trips local times through the existing start | end wire format", () => {
    vi.stubEnv("TZ", "America/Chicago");
    expect(resolveSlot(slot).line).toBe(
      "2027-02-16T15:00:00.000Z | 2027-02-16T15:30:00.000Z",
    );
    vi.stubEnv("TZ", "Asia/Kolkata");
    expect(resolveSlot(slot).line).toBe(
      "2027-02-16T03:30:00.000Z | 2027-02-16T04:00:00.000Z",
    );
  });
  it("does not silently shift a nonexistent time or calendar day", () => {
    vi.stubEnv("TZ", "America/Chicago");
    expect(localInstants("2027-03-14T02:15")).toEqual([]);
    expect(localInstants("2027-02-29T09:00")).toEqual([]);
    expect(localInstants("not a date")).toEqual([]);
    expect(localInstants("2027-11-07T01:30Z")).toEqual([]);
    expect(
      resolveSlot({ ...slot, start: "2027-03-14T02:15" }).start.issue,
    ).toMatch(/does not exist/);
  });
  it("requires explicit offsets for repeated times and compares the resolved instants", () => {
    vi.stubEnv("TZ", "America/Chicago");
    const repeat = {
      ...slot,
      start: "2027-11-07T01:50",
      end: "2027-11-07T01:15",
    };
    const unresolved = resolveSlot(repeat);
    expect(unresolved.start.choices).toHaveLength(2);
    expect(unresolved.line).toBeNull();
    const startChoice = "2027-11-07T06:50:00.000Z",
      endChoice = "2027-11-07T07:15:00.000Z";
    expect(resolveSlot({ ...repeat, startChoice, endChoice }).line).toBe(
      startChoice + " | " + endChoice,
    );
    expect(
      resolveSlot({ ...repeat, startChoice: slot.start, endChoice }).line,
    ).toBeNull();
  });
  it("supports 30 minute transitions", () => {
    vi.stubEnv("TZ", "Australia/Lord_Howe");
    const options = localInstants("2027-04-04T01:45");
    expect(options.map((value) => value.toISOString())).toEqual([
      "2027-04-03T14:45:00.000Z",
      "2027-04-03T15:15:00.000Z",
    ]);
  });
  it("prevents partial, zero duration and negative options", () => {
    expect(resolveSlot({ ...slot, end: "" }).line).toBeNull();
    expect(resolveSlot({ ...slot, end: slot.start }).line).toBeNull();
    expect(resolveSlot({ ...slot, end: "2027-02-15T15:20" }).end.issue).toMatch(
      /after/,
    );
  });
});
