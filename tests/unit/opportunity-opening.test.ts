import { describe, expect, it } from "vitest";

import {
  applicationDateLabel,
  getOpportunityOpening,
} from "@/components/opportunities/opportunity-presentation";
import { getOpeningTiming } from "@/lib/opportunities/opening";
import {
  isOpportunityPreparable,
  isOpportunitySubmittable,
  type StudentOpportunityAccessInput,
} from "@/lib/opportunities/student-visibility";

const now = new Date("2026-12-31T23:59:59.999Z");
const next = new Date(now.getTime() + 1);
const previous = new Date(now.getTime() - 1);
const pending: StudentOpportunityAccessInput = {
  availabilityStatus: "OPENING_SOON",
  deadline: null,
  opensAt: null,
  status: "PUBLISHED",
  verificationStatus: "VERIFIED",
};

describe("opportunity opening dates", () => {
  it("only reports a past opening when submission is available", () => {
    expect(applicationDateLabel(previous, null, false)).toBe("Unavailable");
    expect(applicationDateLabel(previous, null, true)).toBe(
      "Opened Dec 31, 2026",
    );
    expect(applicationDateLabel(null, null, true)).toBe("Open now");
    const opening = getOpportunityOpening(
      { ...pending, opensAt: previous },
      now,
    );
    expect(applicationDateLabel(previous, opening, false)).toBe(
      "Opening date unconfirmed",
    );
  });
  it.each([null, previous, now])(
    "does not infer an opening from %s while status is pending",
    (opensAt) => {
      const input = { ...pending, opensAt };
      expect(getOpportunityOpening(input, now)).toEqual({
        label: "Opening date unconfirmed",
        message: "Check with the host for the next opening date.",
      });
      expect(isOpportunityPreparable(input, now)).toBe(true);
      expect(isOpportunitySubmittable(input, now)).toBe(false);
    },
  );

  it.each(["OPEN", "OPENING_SOON", "ROLLING"] as const)(
    "uses the UTC calendar and the exact opening instant for %s",
    (availabilityStatus) => {
      const input = { ...pending, availabilityStatus, opensAt: next };
      expect(getOpportunityOpening(input, now)).toEqual({
        label: "Opens Jan 1, 2027",
        message: "Applications open Jan 1, 2027.",
      });
      expect(isOpportunitySubmittable(input, now)).toBe(false);
      const accepts = availabilityStatus !== "OPENING_SOON";
      expect(getOpeningTiming(input, next)).toBe(
        accepts ? "opened" : "unconfirmed",
      );
      expect(isOpportunitySubmittable(input, next)).toBe(accepts);
    },
  );

  it.each(["OPEN", "ROLLING"] as const)(
    "does not add an opening warning to %s without a date",
    (availabilityStatus) => {
      const input = { ...pending, availabilityStatus };
      expect(getOpportunityOpening(input, now)).toBeNull();
      expect(isOpportunitySubmittable(input, now)).toBe(true);
    },
  );

  it("suppresses scheduled claims for closed, expired or contradictory schedules", () => {
    expect(
      getOpportunityOpening(
        { ...pending, availabilityStatus: "CLOSED", opensAt: next },
        now,
      ),
    ).toBeNull();
    expect(
      getOpportunityOpening(
        { ...pending, deadline: previous, opensAt: next },
        now,
      ),
    ).toBeNull();
    expect(
      getOpeningTiming({ ...pending, deadline: now, opensAt: next }, now),
    ).toBe("unconfirmed");
    expect(
      getOpeningTiming({ ...pending, deadline: next, opensAt: next }, now),
    ).toBe("scheduled");
  });
});
