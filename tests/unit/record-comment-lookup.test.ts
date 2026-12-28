import { beforeEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "@/generated/prisma/client";
import { readCommentHistory } from "@/app/dashboard/comments/history";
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
  oneTask: vi.fn(),
}));
vi.mock("@clerk/nextjs/server", () => ({ auth: db.auth }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    user: { findUnique: db.user },
    application: { findMany: db.application },
    $queryRaw: db.comment,
    placementRequest: { findMany: db.placement },
    outreachTask: { findMany: db.task, findUnique: db.oneTask },
  },
}));

function commentSql(index = 0) {
  const [parts, ...values] = db.comment.mock.calls[index];
  return Prisma.sql(parts, ...values);
}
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
    authorName: "Former user",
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
      expect(commentSql().values).toEqual([
        ...records
          .slice(1)
          .flatMap((row) => [
            row.id,
            ["INTERNAL", "PARTNER_VISIBLE", "STUDENT_VISIBLE"],
          ]),
        "APPLICATION",
        9,
      ]);
      expect(commentSql().text).toContain("JOIN LATERAL");
      expect(commentSql().text).toContain('c."entityId"=a.id');
      expect(commentSql().text).toContain("c.visibility=ANY(a.allowed)");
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
        ["INTERNAL", "PARTNER_VISIBLE", "STUDENT_VISIBLE"].map((v) =>
          note(id, v),
        ),
      ),
    );
    const lookup = await getRecordCommentLookup("APPLICATION", records);
    expect(commentSql().values).toEqual([
      "owned",
      ["STUDENT_VISIBLE"],
      "linked",
      ["PARTNER_VISIBLE", "STUDENT_VISIBLE"],
      "APPLICATION",
      9,
    ]);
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
      const all = ["INTERNAL", "PARTNER_VISIBLE", "STUDENT_VISIBLE"];
      expect(commentSql().values).toEqual([
        "one",
        all,
        "two",
        all,
        entityType,
        9,
      ]);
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
    db.task.mockResolvedValue([{ id: "assigned", ...related }]);
    db.placement.mockResolvedValue([{ id: "assigned", ...related }]);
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
  it("loads one bounded history per thread without starving short conversations", async () => {
    const records = [
      application("busy", "viewer", "other"),
      application("quiet", "viewer", "other"),
    ];
    db.application.mockResolvedValue(records);
    const busy = Array.from({ length: 9 }, (_, i) => ({
      ...note("busy", "STUDENT_VISIBLE"),
      id: "message-" + (9 - i),
    }));
    db.comment.mockResolvedValueOnce([
      ...busy,
      note("quiet", "STUDENT_VISIBLE"),
    ]);
    const lookup = await getRecordCommentLookup("APPLICATION", records);
    expect(lookup("busy").comments.map((comment) => comment.id)).toEqual(
      busy
        .slice(0, 8)
        .reverse()
        .map((comment) => comment.id),
    );
    expect(lookup("busy").historyViewer).toHaveLength(64);
    expect(lookup("quiet").comments).toHaveLength(1);
    expect(lookup("quiet").historyViewer).toBeUndefined();
    db.application.mockResolvedValueOnce([records[0]]);
    db.comment.mockResolvedValueOnce([busy[8]]);
    const viewer = lookup("busy").historyViewer!;
    const cursor = {
      id: "message-2",
      createdAt: new Date(0),
      direction: "older" as const,
    };
    const older = await readCommentHistory(
      "APPLICATION",
      "busy",
      viewer,
      cursor,
    );
    expect(older).toEqual({
      comments: [expect.objectContaining({ id: "message-1" })],
      hasOlder: false,
      hasNewer: true,
    });
    expect(commentSql(1).values).toContain("message-2");
    expect(commentSql(1).text).toContain('c."createdAt",c.id) <');
    expect(commentSql(1).text).not.toContain("message-2");
    db.application.mockResolvedValue([]);
    expect(
      await readCommentHistory("APPLICATION", "busy", viewer, cursor),
    ).toBeNull();
    expect(db.comment).toHaveBeenCalledTimes(2);
  });
  it("fails closed on stale account, changed audience, malformed input and unavailable history", async () => {
    const records = [application("owned", "viewer", "third")];
    db.application.mockResolvedValue(records);
    db.comment.mockResolvedValue(
      Array.from({ length: 9 }, () => note("owned", "STUDENT_VISIBLE")),
    );
    const lookup = await getRecordCommentLookup("APPLICATION", records);
    const viewer = lookup("owned").historyViewer!;
    const cursor = {
      id: "note",
      createdAt: new Date(),
      direction: "newer" as const,
    };
    for (const id of ["", "bad\0", "x".repeat(257)])
      expect(
        await readCommentHistory("APPLICATION", id, viewer, cursor),
      ).toBeNull();
    expect(
      await readCommentHistory("APPLICATION", "owned", viewer, {
        ...cursor,
        createdAt: new Date(NaN),
      }),
    ).toBeNull();
    expect(db.auth).toHaveBeenCalledTimes(1);
    db.auth.mockResolvedValueOnce({ userId: null });
    expect(
      await readCommentHistory("APPLICATION", "owned", viewer, cursor),
    ).toBeNull();
    db.user.mockResolvedValueOnce({ id: "other", role: "STUDENT" });
    expect(
      await readCommentHistory("APPLICATION", "owned", viewer, cursor),
    ).toBeNull();
    db.application.mockResolvedValueOnce([
      application("owned", "other", "viewer"),
    ]);
    expect(
      await readCommentHistory("APPLICATION", "owned", viewer, cursor),
    ).toBeNull();
    db.user.mockRejectedValueOnce(new Error("Private database failure"));
    expect(
      await readCommentHistory("APPLICATION", "owned", viewer, cursor),
    ).toBeNull();
    expect(db.comment).toHaveBeenCalledTimes(1);
  });
  it("revalidates a staff assignment before returning history after a deletion", async () => {
    db.user.mockResolvedValue({ id: "viewer", role: "STAFF" });
    db.comment.mockResolvedValue(
      Array.from({ length: 9 }, () => note("work", "INTERNAL")),
    );
    const lookup = await getRecordCommentLookup("OUTREACH_TASK", [
      { id: "work" },
    ]);
    const viewer = lookup("work").historyViewer!;
    db.oneTask.mockResolvedValue(null);
    expect(
      await readCommentHistory("OUTREACH_TASK", "work", viewer, {
        id: "msg",
        createdAt: new Date(),
        direction: "older",
      }),
    ).toBeNull();
    expect(db.comment).toHaveBeenCalledTimes(1);
  });
  it("checks non-staff placement and outreach membership together without fetching a roster", async () => {
    const rows = [
      {
        id: "a",
        studentProfile: { userId: "viewer" },
        partnerOrganization: { members: [] },
      },
      {
        id: "b",
        studentProfile: { userId: "unrelated" },
        partnerOrganization: { members: [{ userId: "viewer" }] },
      },
    ];
    db.placement.mockResolvedValue(rows);
    const lookup = await getRecordCommentLookup("PLACEMENT_REQUEST", rows);
    expect(db.placement).toHaveBeenCalledTimes(1);
    expect(
      db.placement.mock.calls[0][0].select.partnerOrganization.select.members,
    ).toMatchObject({ where: { userId: "viewer" }, take: 1 });
    expect(lookup("a").allowedVisibilities).toEqual(["STUDENT_VISIBLE"]);
    expect(lookup("b").allowedVisibilities).toEqual(["PARTNER_VISIBLE"]);
  });
});
