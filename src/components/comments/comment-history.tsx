"use client";
import { useState } from "react";
import type { RecordCommentEntityType } from "@/generated/prisma/enums";
import type {
  CommentWindow,
  RecordCommentView,
} from "@/lib/comments/comment-window";
import { readCommentHistory } from "@/app/dashboard/comments/history";
import { CommentEntries } from "./comment-entries";

export function CommentHistory({
  initial,
  entityType,
  entityId,
  viewer,
}: {
  initial: RecordCommentView[];
  entityType: RecordCommentEntityType;
  entityId: string;
  viewer: string;
}) {
  const [page, setPage] = useState<CommentWindow>({
    comments: initial,
    hasOlder: true,
    hasNewer: false,
  });
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function navigate(direction: "older" | "newer") {
    const anchor =
      direction === "older" ? page.comments[0] : page.comments.at(-1);
    if (!anchor || busy) return;
    setBusy(true);
    setStatus("Loading comments…");
    try {
      const result = await readCommentHistory(entityType, entityId, viewer, {
        direction,
        id: anchor.id,
        createdAt: anchor.createdAt,
      });
      if (!result?.comments.length) {
        setStatus("This conversation may have changed. Refresh to try again.");
        return;
      }
      setPage(result);
      setStatus(
        direction === "older"
          ? "Showing older comments."
          : "Showing newer comments.",
      );
    } catch {
      setStatus("Unable to load comments. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          className="workspace-secondary"
          type="button"
          disabled={!page.hasOlder || busy}
          onClick={() => void navigate("older")}
        >
          Older comments
        </button>
        <button
          className="workspace-secondary"
          type="button"
          disabled={!page.hasNewer || busy}
          onClick={() => void navigate("newer")}
        >
          Newer comments
        </button>
        <span role="status" className="text-sm text-muted-foreground">
          {status}
        </span>
      </div>
      <CommentEntries comments={page.comments} />
    </div>
  );
}
