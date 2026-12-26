import { describe, it, expect } from "vitest";
import { institutionStage } from "@/lib/partner/pipeline";
describe("institutional status", () => {
  const listed = {
    status: "NOT_CONTACTED",
    verificationStatus: "VERIFIED",
    opportunityCount: 3,
    memberCount: 0,
    livePartnerOffer: false,
  } as const;
  it("separates represented hosts from partnerships", () => {
    expect(institutionStage(listed)).toBe("Represented organization");
    expect(institutionStage({ ...listed, memberCount: 1 })).toBe(
      "Prospective partner",
    );
    expect(institutionStage({ ...listed, status: "CONTACTED" })).toBe(
      "Contacted organization",
    );
    expect(institutionStage({ ...listed, status: "INTERESTED" })).toBe(
      "Interested organization",
    );
  });
  it("requires verified explicit partnership and live partner inventory", () => {
    const partner = { ...listed, status: "PARTNERED" } as const;
    expect(institutionStage(partner)).toBe("Verified institutional partner");
    expect(institutionStage({ ...partner, livePartnerOffer: true })).toBe(
      "Active opportunity provider",
    );
    expect(
      institutionStage({
        ...partner,
        livePartnerOffer: true,
        verificationStatus: "IN_REVIEW",
      }),
    ).toBe("Verification pending");
    expect(
      institutionStage({
        ...partner,
        livePartnerOffer: true,
        verificationStatus: "SUSPENDED",
      }),
    ).toBe("Suspended");
  });
});
