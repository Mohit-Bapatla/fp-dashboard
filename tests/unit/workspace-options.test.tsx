import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findWorkspaceOptions } from "@/app/dashboard/student/workspace-options";
import {
  readWorkspaceOptions,
  workspaceViewer,
} from "@/lib/student/workspace-options";
import { WorkspaceSelect } from "@/components/student/workspace-select";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  user: vi.fn(),
  applications: vi.fn(),
  resumes: vi.fn(),
}));
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.user },
    application: { findMany: mocks.applications },
    resume: { findMany: mocks.resumes },
  },
}));

const profile = {
  id: "owner",
  school: "Private",
  gradeYear: "HS_11",
  city: "Austin",
  state: "TX",
  country: "USA",
  interestedSpecialties: ["Medicine"],
  opportunityTypes: ["RESEARCH"],
  availability: ["Weekends"],
  careerGoals: "Private notes",
};
const user = {
  role: "STUDENT",
  partnerMemberships: [],
  studentProfile: profile,
};
const viewer = workspaceViewer("clerk-id", profile.id);
const query = { kind: "application", page: 1, search: "" } as const;
const app = (id: string) => ({
  id,
  opportunity: {
    title: "Summer",
    studentOrganizationName: null,
    organization: { name: "Lab" },
  },
});
const resume = (id: string) => ({
  id,
  fileName: "Proposal.pdf",
  updatedAt: new Date("2026-12-22T12:01:00Z"),
});

describe("student workspace choices", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.auth.mockResolvedValue({
      userId: "clerk-id",
      sessionClaims: { metadata: { role: "STUDENT" } },
    });
    mocks.user.mockResolvedValue(user);
    mocks.applications.mockResolvedValue([]);
    mocks.resumes.mockResolvedValue([]);
  });
  it("reads only the next 20 owned application choices, with a stable final key", async () => {
    mocks.applications.mockResolvedValueOnce(
      Array.from({ length: 21 }, (_, index) => app("id-" + index)),
    );
    const result = await findWorkspaceOptions(viewer, {
      ...query,
      page: 3,
      search: " %_",
    });
    expect(result?.items).toHaveLength(20);
    expect(result?.hasNext).toBe(true);
    expect(result?.items[0]).toEqual({ id: "id-0", label: "Summer - Lab" });
    expect(mocks.applications).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          studentProfileId: "owner",
          opportunity: expect.objectContaining({
            OR: [
              { visibility: "PUBLIC_DIRECTORY" },
              { visibility: "STUDENT_PRIVATE", studentOwnerProfileId: "owner" },
            ],
          }),
        }),
        orderBy: [{ lastActivityAt: "desc" }, { id: "asc" }],
        skip: 40,
        take: 21,
      }),
    );
    const where = mocks.applications.mock.calls[0][0].where;
    expect(where.opportunity.AND[0].OR[0].title.contains).toBe("\\%\\_");
    expect(JSON.stringify(result)).not.toMatch(/Private|notes|owner/);
  });
  it("pins an older selection by ID within the owner boundary", async () => {
    mocks.resumes
      .mockResolvedValueOnce([resume("first")])
      .mockResolvedValueOnce([resume("older")]);
    const result = await readWorkspaceOptions(
      "owner",
      { ...query, kind: "resume" },
      "older",
    );
    expect(mocks.resumes.mock.calls[1][0]).toEqual({
      where: { studentProfileId: "owner", id: "older" },
      select: { id: true, fileName: true, updatedAt: true },
      skip: 0,
      take: 1,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    });
    const html = renderToStaticMarkup(
      <WorkspaceSelect
        initial={result}
        viewer={viewer}
        name="resumeId"
        label="Resume"
        placeholder="Choose"
      />,
    );
    expect(html).toContain('value="older" selected=""');
    expect(html).toContain("Dec 22, 2026");
    expect(html).not.toMatch(/Search resumes|parsedText|fileUrl/);
  });
  it("keeps only bounded search controls and selected values in the form", async () => {
    mocks.applications.mockResolvedValueOnce(
      Array.from({ length: 21 }, (_, idx) => app("id-" + idx)),
    );
    const options = await readWorkspaceOptions("owner", query, "missing");
    expect(options.selected).toBeNull();
    expect(mocks.applications.mock.calls[1][0].where).toMatchObject({
      studentProfileId: "owner",
      id: "missing",
    });
    const html = renderToStaticMarkup(
      <WorkspaceSelect
        initial={options}
        viewer={viewer}
        name="applicationId"
        label="Application"
        placeholder="Choose"
        required
      />,
    );
    expect(html).toContain('aria-label="Search applications"');
    expect(html).toContain('aria-label="Next applications"');
    expect(html.match(/name="/g) ?? []).toHaveLength(1);
  });
  it("does not select an absent or foreign resume on a second page", async () => {
    const result = await findWorkspaceOptions(viewer, {
      ...query,
      kind: "resume",
      page: 2,
    });
    expect(result).toEqual({
      items: [],
      selected: null,
      page: 2,
      hasNext: false,
    });
    expect(mocks.resumes.mock.calls[0][0]).toMatchObject({
      where: { studentProfileId: "owner" },
      select: { fileName: true, id: true, updatedAt: true },
      skip: 20,
      take: 21,
    });
  });
  it.each([
    null,
    { ...user, role: "STAFF" },
    { ...user, partnerMemberships: [{ id: "linked" }] },
    { ...user, studentProfile: null },
    { ...user, studentProfile: { ...profile, gradeYear: null } },
  ])(
    "rejects missing, incomplete or conflicting accounts %#",
    async (dbUser) => {
      mocks.user.mockResolvedValueOnce(dbUser);
      expect(await findWorkspaceOptions(viewer, query)).toBeNull();
      expect(mocks.applications).not.toHaveBeenCalled();
    },
  );
  it("rejects a different current account, absent or non-student sessions and errors", async () => {
    mocks.auth.mockResolvedValueOnce({ userId: null }).mockResolvedValueOnce({
      userId: "clerk-id",
      sessionClaims: { metadata: { role: "STAFF" } },
    });
    expect(await findWorkspaceOptions(viewer, query)).toBeNull();
    expect(await findWorkspaceOptions(viewer, query)).toBeNull();
    expect(mocks.user).not.toHaveBeenCalled();
    expect(
      await findWorkspaceOptions(workspaceViewer("other", "private"), query),
    ).toBeNull();
    mocks.user.mockRejectedValueOnce(new Error("Private"));
    expect(await findWorkspaceOptions(viewer, query)).toBeNull();
    expect(mocks.applications).not.toHaveBeenCalled();
  });
  it.each([
    { page: 0 },
    { page: 1.2 },
    { page: 1e20 },
    { search: "x".repeat(121) },
    { search: "\0" },
  ])("rejects invalid parameters before work %#", async (bad) => {
    expect(await findWorkspaceOptions(viewer, { ...query, ...bad })).toBeNull();
    expect(mocks.auth).not.toHaveBeenCalled();
  });
});
