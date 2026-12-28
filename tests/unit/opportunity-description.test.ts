import { describe, it, expect } from "vitest";
import { metadataDescription } from "@/lib/public/opportunity-description";

const record = {
  location: "Boston, MA",
  organization: { name: "Example Institute" },
  type: "RESEARCH" as const,
  shortDescription: "Full-time summer research placement.",
  description: "Review the published eligibility requirements.",
};
describe("Search description deadline accuracy", () => {
  it("never advertises a later unqualified date across midnight", () => {
    const description = metadataDescription({
      ...record,
      deadline: new Date("2027-02-01T23:59:00-05:00"),
      location: "Massachusetts ".repeat(30),
    });
    expect(description).toMatch(/^Deadline Feb 2, 2027 · 04:59 UTC/);
    expect(description.length).toBeLessThanOrEqual(160);
  });
  it("keeps a calendar-only cutoff distinct from an unknown date", () => {
    expect(
      metadataDescription({
        ...record,
        deadline: new Date("2027-02-01T00:00:00Z"),
      }),
    ).toBe(
      "Deadline Feb 1, 2027 · Boston, MA. Full-time summer research placement.",
    );
    expect(metadataDescription({ ...record, deadline: null })).toBe(
      "Boston, MA. Full-time summer research placement.",
    );
  });
});
