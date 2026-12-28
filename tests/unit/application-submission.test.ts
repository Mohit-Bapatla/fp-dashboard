import { describe, expect, it } from "vitest";
import {
  hasBeenSubmitted,
  submittedApplicationScope,
} from "@/lib/applications/submission";
import { preparatoryApplicationStatuses } from "@/lib/student/application-workspace";
describe("application submission boundary", () => {
  const submittedAt = new Date(0);
  it.each(preparatoryApplicationStatuses)(
    "keeps %s in the student's workspace even with an old timestamp",
    (status) => {
      expect(hasBeenSubmitted({ status, submittedAt })).toBe(false);
      expect(submittedApplicationScope.AND[0].status.in).not.toContain(status);
    },
  );
  it.each([
    "SUBMITTED",
    "INTERVIEW",
    "ACCEPTED",
    "WAITLISTED",
    "REJECTED",
    "WITHDRAWN",
    "UNDER_REVIEW",
  ] as const)("requires a submission timestamp for %s", (status) => {
    expect(hasBeenSubmitted({ status, submittedAt: null })).toBe(false);
    expect(hasBeenSubmitted({ status, submittedAt })).toBe(true);
    expect(submittedApplicationScope.AND[0].status.in).toContain(status);
  });
  it("retains both restrictions alongside a narrower UI status filter", () => {
    expect({ ...submittedApplicationScope, status: "DRAFT" }).toMatchObject({
      submittedAt: { not: null },
      AND: [{ status: { in: expect.not.arrayContaining(["DRAFT"]) } }],
    });
  });
});
