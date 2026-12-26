import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  audit: vi.fn(),
  deleteMany: vi.fn(),
  findFirstOpportunity: vi.fn(),
  findFirstSaved: vi.fn(),
  rate: vi.fn(),
  revalidate: vi.fn(),
  updateMany: vi.fn(),
  upsert: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/lib/audit/audit-log", () => ({ createAuditLog: mocks.audit }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    opportunity: { findFirst: mocks.findFirstOpportunity },
    savedOpportunity: {
      deleteMany: mocks.deleteMany,
      findFirst: mocks.findFirstSaved,
      updateMany: mocks.updateMany,
      upsert: mocks.upsert,
    },
  },
}));
vi.mock("@/lib/security/rate-limit", () => ({ enforceRateLimit: mocks.rate }));
vi.mock("@/lib/student/authorization", () => ({
  assertStudentAccess: vi.fn().mockResolvedValue({ userId: "clerk-1" }),
}));
vi.mock("@/lib/student/profile", () => ({
  getCurrentStudentProfile: vi.fn().mockResolvedValue({
    id: "user-1",
    studentProfile: {
      availability: ["Weekends"],
      careerGoals: "Explore clinical care",
      city: "Chicago",
      country: "United States",
      gradeYear: "College freshman",
      id: "profile-1",
      interestedSpecialties: ["Pediatrics"],
      opportunityTypes: ["SHADOWING"],
      school: "Example University",
      state: "Illinois",
    },
  }),
}));

import {
  setFollowReopening,
  unsaveOpportunity,
  updateDiscoverSave,
} from "@/app/dashboard/student/saved/actions";

describe("saved closed-program mutations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rate.mockResolvedValue({ allowed: true });
    mocks.findFirstSaved.mockResolvedValue({ id: "saved-1" });
  });
  it("updates follow state by saved-record ownership without requiring a published opportunity", async () => {
    const form = new FormData();
    form.set("opportunityId", "closed-1");
    form.set("followReopening", "true");
    await setFollowReopening(form);
    expect(mocks.findFirstOpportunity).not.toHaveBeenCalled();
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { studentProfileId: "profile-1", opportunityId: "closed-1" },
      data: { followReopening: true },
    });
  });
  it("unsaves by saved-record ownership without requiring publication", async () => {
    const form = new FormData();
    form.set("opportunityId", "archived-1");
    await unsaveOpportunity(form);
    expect(mocks.findFirstOpportunity).not.toHaveBeenCalled();
    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: { studentProfileId: "profile-1", opportunityId: "archived-1" },
    });
  });
  it("persists the current student’s save, clears dismissal and refreshes all directory surfaces", async () => {
    mocks.findFirstOpportunity.mockResolvedValue({ id: "opp-1" });
    mocks.upsert.mockResolvedValue({ id: "saved-1" });
    await expect(updateDiscoverSave("opp-1", true)).resolves.toBe(true);
    expect(mocks.findFirstOpportunity).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: "PUBLISHED",
          visibility: "PUBLIC_DIRECTORY",
          verificationStatus: "VERIFIED",
          id: "opp-1",
        }),
      }),
    );
    expect(mocks.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: {
          studentProfileId: "profile-1",
          opportunityId: "opp-1",
          watchSnapshot: expect.stringMatching(/^v1/),
        },
        update: {
          dismissedAt: null,
          watchSnapshot: expect.stringMatching(/^v1/),
        },
      }),
    );
    expect(mocks.audit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "OPPORTUNITY_SAVED",
        actorId: "user-1",
      }),
    );
    for (const path of [
      "/opportunities",
      "/opportunities/opp-1",
      "/dashboard/student/discover",
      "/dashboard/student/saved",
      "/dashboard/student/opportunities",
      "/dashboard/student/opportunities/opp-1",
    ]) {
      expect(mocks.revalidate).toHaveBeenCalledWith(path);
    }
  });
  it("shows no success when a request is invalid, unavailable or rate limited", async () => {
    await expect(updateDiscoverSave("", true)).resolves.toBe(false);
    await expect(updateDiscoverSave("a".repeat(129), true)).resolves.toBe(
      false,
    );
    expect(mocks.rate).not.toHaveBeenCalled();
    mocks.findFirstOpportunity.mockResolvedValueOnce(null);
    await expect(updateDiscoverSave("closed", true)).resolves.toBe(false);
    mocks.rate.mockResolvedValue({ allowed: false });
    await expect(updateDiscoverSave("opp-1", false)).resolves.toBe(false);
    expect(mocks.upsert).not.toHaveBeenCalled();
    expect(mocks.deleteMany).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
  });
});
