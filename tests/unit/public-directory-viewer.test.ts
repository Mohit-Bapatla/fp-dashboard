import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  saved: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.user },
    savedOpportunity: { findMany: mocks.saved },
  },
}));

import { getDirectoryViewer } from "@/lib/public/directory-viewer";

const student = { userId: "viewer", role: "STUDENT" } as const;
const profile = {
  id: "profile-1",
  school: "Test",
  gradeYear: "11",
  city: "Austin",
  state: "TX",
  country: "US",
  interestedSpecialties: ["Research"],
  opportunityTypes: ["RESEARCH"],
  availability: ["summer"],
  careerGoals: "Explore healthcare.",
};

describe("public directory bookmarks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user.mockResolvedValue({ studentProfile: profile });
    mocks.saved.mockResolvedValue([]);
  });

  it("provides no bookmark lookup to signed-out visitors or non-students", async () => {
    expect(await getDirectoryViewer({ userId: null, role: null })).toBeNull();
    expect(
      await getDirectoryViewer({ userId: "user", role: "ADMIN" }),
    ).toBeNull();
    expect(mocks.user).not.toHaveBeenCalled();
    expect(mocks.saved).not.toHaveBeenCalled();
  });

  it("preserves the onboarding path for an incomplete profile", async () => {
    mocks.user.mockResolvedValueOnce({
      studentProfile: { ...profile, school: null },
    });
    const viewer = await getDirectoryViewer(student);
    expect(await viewer?.savedFor(["a"])).toBeUndefined();
    expect(mocks.saved).not.toHaveBeenCalled();
  });

  it("loads only visible card IDs belonging to the requesting student", async () => {
    const viewerA = await getDirectoryViewer(student);
    mocks.user.mockResolvedValueOnce({
      studentProfile: { ...profile, id: "profile-2" },
    });
    const viewerB = await getDirectoryViewer({ ...student, userId: "second" });
    expect(
      mocks.user.mock.calls[0][0].select.studentProfile.select,
    ).not.toHaveProperty("savedOpportunities");
    mocks.saved.mockResolvedValueOnce([{ opportunityId: "a" }]);
    expect(await viewerA?.savedFor(["a", "b", "a"])).toEqual(new Set(["a"]));
    expect(await viewerB?.savedFor(["a", "b"])).toEqual(new Set());
    for (const number of [1, 2]) {
      expect(mocks.saved).toHaveBeenNthCalledWith(number, {
        select: { opportunityId: true },
        take: 2,
        where: {
          studentProfileId: "profile-" + number,
          dismissedAt: null,
          opportunityId: { in: ["a", "b"] },
        },
      });
    }
  });

  it("does no database work for empty or excessively large pages", async () => {
    const viewer = await getDirectoryViewer(student);
    expect(await viewer?.savedFor([])).toEqual(new Set());
    await expect(
      viewer?.savedFor(Array.from({ length: 101 }, (_, i) => String(i))),
    ).rejects.toThrow(RangeError);
    expect(mocks.saved).not.toHaveBeenCalled();
  });
});
