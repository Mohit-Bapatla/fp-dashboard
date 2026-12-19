import { beforeEach, describe, expect, it, vi } from "vitest";

import { submittedApplicationScope } from "@/lib/applications/submission";
import {
  assertCanCreateRecordComment,
  emptyCommentThread,
  getRecordCommentLookup,
} from "@/lib/comments/record-comments";

const db = vi.hoisted(() => ({
  auth: vi.fn(),
  user: vi.fn(),
  application: vi.fn(),
  comment: vi.fn(),
  placement: vi.fn(),
  task: vi.fn(),
}));
vi.mock("@clerk/nextjs/server", () => ({ auth: db.auth }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    user: { findUnique: db.user },
    application: { findMany: db.application },
    recordComment: { findMany: db.comment },
    placementRequest: { findUnique: db.placement },
    outreachTask: { findUnique: db.task },
  },
}));

function application(
  id: string,
  student: string,
  member: string,
  placeholder = false,
  visibility = "PUBLIC_DIRECTORY",
) {
  return {
    id,
    status: "SUBMITTED",
    submittedAt: new Date(0),
    studentProfile: { userId: student },
    opportunity: {
      visibility,
      organization: {
        isSystemPlaceholder: placeholder,
        members: [{ userId: member }],
      },
    },
  };
}
function note(entityId: string, visibility: string) {
  return {
    id: entityId + "-" + visibility,
    entityId,
    visibility,
    author: null,
    createdAt: new Date(0),
    body: "Note",
  };
}
const owner = { id: "viewer", role: "STUDENT" };

describe("comment access on list pages", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.auth.mockResolvedValue({ userId: "current" });
    db.user.mockResolvedValue(owner);
    db.application.mockResolvedValue([]);
    db.comment.mockResolvedValue([]);
  });
  it("does no work for an empty queue and discloses no data without a provisioned account", async () => {
    const empty = await getRecordCommentLookup("APPLICATION", []);
    expect(db.auth).not.toHaveBeenCalled();
    expect(empty("missing")).toEqual(emptyCommentThread());
    db.auth.mockResolvedValueOnce({ userId: null });
    const anonymous = await getRecordCommentLookup("APPLICATION", [
      { id: "a" },
    ]);
    expect(anonymous("a")).toEqual(emptyCommentThread());
    expect(db.user).not.toHaveBeenCalled();
    db.user.mockResolvedValueOnce(null);
    const unknown = await getRecordCommentLookup("APPLICATION", [{ id: "a" }]);
    expect(unknown("a")).toEqual(emptyCommentThread());
    expect(db.application).not.toHaveBeenCalled();
    expect(db.comment).not.toHaveBeenCalled();
  });
  it.each(["STAFF", "ADMIN", "SUPER_ADMIN"])(
    "batches a %s page and keeps the public application restriction",
    async (role) => {
      db.user.mockResolvedValue({ id: "viewer", role });
      const records = Array.from({ length: 20 }, (_, i) => ({
        id: "record-" + i,
      }));
      db.application.mockResolvedValue(records.slice(1));
      db.comment.mockResolvedValue([
        note("record-1", "INTERNAL"),
        note("record-0", "INTERNAL"),
      ]);
      const lookup = await getRecordCommentLookup("APPLICATION", records);
      for (const op of [db.auth, db.user, db.application, db.comment])
        expect(op).toHaveBeenCalledTimes(1);
      expect(db.application).toHaveBeenCalledWith({
        where: {
          ...submittedApplicationScope,
          id: { in: records.map((r) => r.id) },
          opportunity: {
            visibility: "PUBLIC_DIRECTORY",
            organization: { isSystemPlaceholder: false },
          },
        },
        select: { id: true },
      });
      expect(db.comment.mock.calls[0][0].where.OR).toEqual(
        ["INTERNAL", "PARTNER_VISIBLE", "STUDENT_VISIBLE"].map(
          (visibility) => ({
            visibility,
            entityId: { in: records.slice(1).map((r) => r.id) },
          }),
        ),
      );
      expect(lookup("record-0")).toEqual(emptyCommentThread());
      expect(lookup("record-1").comments[0].id).toBe("record-1-INTERNAL");
      expect(lookup("record-2").comments).toHaveLength(0);
    },
  );
  it("uses each application's relationship, including student ownership before overlapping membership", async () => {
    db.user.mockResolvedValue({ id: "viewer", role: "PARTNER" });
    const records = [
      application("owned", "viewer", "viewer"),
      application("linked", "other", "viewer"),
      application("placeholder", "other", "viewer", true),
      application("private", "other", "viewer", false, "STUDENT_PRIVATE"),
      application("unlinked", "other", "third"),
    ];
    db.application.mockResolvedValue(records);
    db.comment.mockResolvedValue(
      records.flatMap(({ id }) =>
        ["INTERNAL", "STUDENT_VISIBLE", "PARTNER_VISIBLE"].map((v) =>
          note(id, v),
        ),
      ),
    );
    const lookup = await getRecordCommentLookup("APPLICATION", records);
    expect(db.comment.mock.calls[0][0].where).toEqual({
      entityType: "APPLICATION",
      OR: [
        {
          visibility: "STUDENT_VISIBLE",
          entityId: { in: ["owned", "linked"] },
        },
        { visibility: "PARTNER_VISIBLE", entityId: { in: ["linked"] } },
      ],
    });
    expect(lookup("owned").comments.map((c) => c.visibility)).toEqual([
      "STUDENT_VISIBLE",
    ]);
    expect(lookup("linked").comments.map((c) => c.visibility)).toEqual([
      "STUDENT_VISIBLE",
      "PARTNER_VISIBLE",
    ]);
    expect(lookup("linked").allowedVisibilities).toEqual(["PARTNER_VISIBLE"]);
    for (const id of ["placeholder", "unlinked", "private", "missing"])
      expect(lookup(id)).toEqual(emptyCommentThread());
  });
  it("keeps preparatory and undated records private even for linked partners", async () => {
    db.user.mockResolvedValue({ id: "viewer", role: "PARTNER" });
    const records = [
      { ...application("draft", "other", "viewer"), status: "PREPARING" },
      { ...application("undated", "other", "viewer"), submittedAt: null },
    ];
    db.application.mockResolvedValueOnce(records);
    const lookup = await getRecordCommentLookup("APPLICATION", records);
    for (const record of records) {
      expect(lookup(record.id)).toEqual(emptyCommentThread());
      db.application.mockResolvedValueOnce([record]);
      expect(
        await assertCanCreateRecordComment({
          entityType: "APPLICATION",
          entityId: record.id,
          visibility: "PARTNER_VISIBLE",
        }),
      ).toBeNull();
    }
    expect(db.comment).not.toHaveBeenCalled();
  });
  it("does not query comments when no records are allowed", async () => {
    db.application.mockResolvedValue([
      application("other", "student", "third"),
    ]);
    const lookup = await getRecordCommentLookup("APPLICATION", [
      { id: "other" },
    ]);
    expect(lookup("other")).toEqual(emptyCommentThread());
    expect(db.comment).not.toHaveBeenCalled();
  });
  it("keeps a student's private application notes readable only at student visibility", async () => {
    db.application.mockResolvedValue([
      {
        ...application("own", "viewer", "third", true, "STUDENT_PRIVATE"),
        status: "PREPARING",
        submittedAt: null,
      },
    ]);
    const record = { entityType: "APPLICATION", entityId: "own" } as const;
    expect(
      await assertCanCreateRecordComment({ ...record, visibility: "INTERNAL" }),
    ).toBeNull();
    expect(
      await assertCanCreateRecordComment({
        ...record,
        visibility: "PARTNER_VISIBLE",
      }),
    ).toBeNull();
    expect(
      await assertCanCreateRecordComment({
        ...record,
        visibility: "STUDENT_VISIBLE",
      }),
    ).toEqual(owner);
  });
  it.each(["PLACEMENT_REQUEST", "OUTREACH_TASK"] as const)(
    "loads one set of staff comments per %s list without reloading each assignment",
    async (entityType) => {
      db.user.mockResolvedValue({ id: "viewer", role: "STAFF" });
      await getRecordCommentLookup(entityType, [
        { id: "one" },
        { id: "two" },
        { id: "one" },
      ]);
      expect(db.user).toHaveBeenCalledTimes(1);
      expect(db.comment).toHaveBeenCalledTimes(1);
      expect(db.comment.mock.calls[0][0].where.entityType).toBe(entityType);
      expect(db.comment.mock.calls[0][0].where.OR[0]).toEqual({
        visibility: "INTERNAL",
        entityId: { in: ["one", "two"] },
      });
      expect(db.task).not.toHaveBeenCalled();
      expect(db.placement).not.toHaveBeenCalled();
    },
  );
  it("gives a partner no internal access to placement or outreach threads", async () => {
    db.user.mockResolvedValue({ id: "viewer", role: "PARTNER" });
    const related = {
      partnerOrganization: { members: [{ userId: "viewer" }] },
      studentProfile: { userId: "student" },
    };
    db.task.mockResolvedValue(related);
    db.placement.mockResolvedValue(related);
    for (const entityType of ["PLACEMENT_REQUEST", "OUTREACH_TASK"] as const) {
      const record = { entityId: "assigned", entityType };
      expect(
        await assertCanCreateRecordComment({
          ...record,
          visibility: "INTERNAL",
        }),
      ).toBeNull();
      const lookup = await getRecordCommentLookup(entityType, [
        { id: "assigned" },
      ]);
      expect(lookup("assigned").allowedVisibilities).toEqual([
        "PARTNER_VISIBLE",
      ]);
    }
  });
});
