"use server";
import type { RecordCommentEntityType } from "@/generated/prisma/enums";
import type { CommentCursor } from "@/lib/comments/comment-window";
import { getAdjacentCommentWindow } from "@/lib/comments/record-comments";

export async function readCommentHistory(
  entityType: RecordCommentEntityType,
  entityId: string,
  viewer: string,
  cursor: CommentCursor,
) {
  try {
    return await getAdjacentCommentWindow(entityType, entityId, viewer, cursor);
  } catch {
    return null;
  }
}
