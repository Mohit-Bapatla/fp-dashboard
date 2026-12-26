import { describe, expect, it } from "vitest";
import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import { deadlineLabel } from "@/components/opportunities/opportunity-presentation";
import { isOpportunitySubmittable } from "@/lib/opportunities/student-visibility";

describe("official host deadlines", () => {
  it("keeps calendar days stable and displays a time zone on precise cutoffs", () => {
    expect(formatOfficialDeadline(new Date("2027-01-20T00:00:00Z"))).toBe(
      "Jan 20, 2027",
    );
    expect(formatOfficialDeadline(new Date("2027-01-21T04:59:00Z"))).toBe(
      "Jan 21, 2027 · 04:59 UTC",
    );
    expect(formatOfficialDeadline(Date.parse("2027-01-10T23:59:00Z"))).toBe(
      "Jan 10, 2027 · 23:59 UTC",
    );
  });
  it("honors the actual instant of a Pacific evening cutoff that crosses UTC midnight", () => {
    const deadline = new Date("2027-03-02T23:59:00-08:00");
    const item = {
      deadline,
      availabilityStatus: "OPEN",
      verificationStatus: "VERIFIED",
      opensAt: null,
      status: "PUBLISHED",
      isRolling: false,
    } as const;
    expect(deadlineLabel(item)).toBe("Due Mar 3, 2027 · 07:59 UTC");
    expect(
      isOpportunitySubmittable(item, new Date("2027-03-03T02:00:00Z")),
    ).toBe(true);
    expect(
      isOpportunitySubmittable(item, new Date("2027-03-03T07:59:00.001Z")),
    ).toBe(false);
  });
});

import {
  parseCalendarInput,
  retainKnownTime,
} from "@/lib/opportunities/calendar-input";

describe("calendar-only editor", () => {
  it("does not roll invalid calendar inputs into the next month", () => {
    expect(parseCalendarInput("2027-02-29")).toBeNull();
    expect(parseCalendarInput("2028-02-29")?.toISOString()).toBe(
      "2028-02-29T00:00:00.000Z",
    );
    expect(parseCalendarInput("2027-02-28T18:00Z")).toBeNull();
  });
  it("retains an existing time only while its calendar day is unchanged", () => {
    const stored = new Date("2027-01-21T04:59:00Z");
    expect(retainKnownTime(parseCalendarInput("2027-01-21"), stored)).toEqual(
      stored,
    );
    expect(
      retainKnownTime(parseCalendarInput("2027-01-22"), stored)?.toISOString(),
    ).toBe("2027-01-22T00:00:00.000Z");
    expect(retainKnownTime(null, stored)).toBeNull();
    expect(retainKnownTime(new Date("2027-01-21T05:00Z"), stored)).not.toEqual(
      stored,
    );
  });
});
