import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type {
  RecordCommentEntityType,
  RecordCommentVisibility,
} from "@/generated/prisma/enums";
import { prisma } from "@/lib/db/prisma";

export type RecordCommentView = {
  authorName: string;
  body: string;
  createdAt: Date;
  id: string;
  visibility: RecordCommentVisibility;
};
export type CommentCursor = Pick<RecordCommentView, "id" | "createdAt"> & {
  direction: "older" | "newer";
};
export type CommentWindow = {
  comments: RecordCommentView[];
  hasOlder: boolean;
  hasNewer: boolean;
};
type Permission = { canView: RecordCommentVisibility[] };
type Row = RecordCommentView & { entityId: string };
const pageSize = 8;
export const recordBatchSize = 20;

export function validCommentCursor(cursor: CommentCursor) {
  return (
    !!cursor &&
    (cursor.direction === "older" || cursor.direction === "newer") &&
    typeof cursor.id === "string" &&
    cursor.id.length > 0 &&
    cursor.id.length <= 256 &&
    !cursor.id.includes("\0") &&
    cursor.createdAt instanceof Date &&
    Number.isFinite(cursor.createdAt.getTime())
  );
}

// Keep each audience bound to its own record, including on mixed-owner pages.
// Limit each record independently so a busy thread cannot starve another.
export async function readCommentWindows(
  entityType: RecordCommentEntityType,
  access: ReadonlyMap<string, Permission>,
  cursor?: CommentCursor,
  db: Pick<Prisma.TransactionClient, "$queryRaw"> = prisma,
) {
  const windows = new Map<string, CommentWindow>();
  if (!access.size) return windows;
  if (
    access.size > recordBatchSize ||
    (cursor && (access.size !== 1 || !validCommentCursor(cursor)))
  )
    throw new Error("Invalid comment window.");
  const audience = Array.from(
    access,
    ([id, permission]) =>
      Prisma.sql`(${id}::text,${permission.canView}::"RecordCommentVisibility"[])`,
  );
  const newer = cursor?.direction === "newer";
  const order = newer ? Prisma.sql`ASC` : Prisma.sql`DESC`;
  const comparison = newer ? Prisma.sql`>` : Prisma.sql`<`;
  const boundary = cursor
    ? Prisma.sql`AND (c."createdAt",c.id) ${comparison} (${cursor.createdAt.toISOString()}::timestamp,${cursor.id}::text)`
    : Prisma.empty;
  const rows = await db.$queryRaw<Row[]>`
   WITH audience(id,allowed) AS (VALUES ${Prisma.join(audience)})
   SELECT r."entityId",r.id,r.body,r."createdAt",r.visibility::text AS visibility,
      coalesce(nullif(btrim(concat_ws(' ',nullif(u."firstName",''),nullif(u."lastName",''))),''),u.email,'Former user') AS "authorName"
   FROM audience a
   JOIN LATERAL (
     SELECT c.id,c."entityId",c."authorId",c.body,c."createdAt",c.visibility
     FROM "RecordComment" c
     WHERE c."entityType"=${entityType}::"RecordCommentEntityType" AND c."entityId"=a.id
       AND c.visibility=ANY(a.allowed) ${boundary}
     ORDER BY c."createdAt" ${order},c.id ${order} LIMIT ${pageSize + 1}
   ) r ON true LEFT JOIN "User" u ON u.id=r."authorId"
   ORDER BY r."entityId",r."createdAt" ${order},r.id ${order}`;
  for (const [id] of access)
    windows.set(id, { comments: [], hasOlder: false, hasNewer: false });
  for (const { entityId, ...comment } of rows) {
    if (!access.get(entityId)?.canView.includes(comment.visibility)) continue;
    const window = windows.get(entityId)!;
    if (window.comments.length < pageSize) window.comments.push(comment);
    else if (newer) window.hasNewer = true;
    else window.hasOlder = true;
  }
  for (const window of windows.values()) {
    if (!newer) window.comments.reverse();
    if (cursor && window.comments.length) {
      if (newer) window.hasOlder = true;
      else window.hasNewer = true;
    }
  }
  return windows;
}
