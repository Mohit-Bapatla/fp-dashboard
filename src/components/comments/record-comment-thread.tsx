import { CommentEntries, formatVisibility } from "./comment-entries";
import { CommentHistory } from "./comment-history";
import { addRecordComment } from "@/app/dashboard/comments/actions";
import type { RecordCommentEntityType } from "@/generated/prisma/enums";
import type { RecordCommentThread as RecordCommentThreadData } from "@/lib/comments/record-comments";

type RecordCommentThreadProps = {
  entityId: string;
  entityType: RecordCommentEntityType;
  redirectTo: string;
  thread: RecordCommentThreadData;
  title?: string;
};

export function RecordCommentThread({
  entityId,
  entityType,
  redirectTo,
  thread,
  title = "Comments",
}: RecordCommentThreadProps) {
  if (thread.comments.length === 0 && thread.allowedVisibilities.length === 0) {
    return null;
  }

  return (
    <section className="mt-5 rounded-lg border border-border bg-background p-4">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {thread.historyViewer ? (
        <CommentHistory
          key={thread.historyViewer + thread.comments.at(-1)?.id}
          initial={thread.comments}
          viewer={thread.historyViewer}
          entityType={entityType}
          entityId={entityId}
        />
      ) : (
        <CommentEntries comments={thread.comments} />
      )}
      {thread.allowedVisibilities.length > 0 ? (
        <form action={addRecordComment} className="mt-4 grid gap-3">
          <input name="entityId" type="hidden" value={entityId} />
          <input name="entityType" type="hidden" value={entityType} />
          <input name="redirectTo" type="hidden" value={redirectTo} />
          <label className="text-sm font-medium text-foreground">
            Visibility
            <select className="workspace-field mt-2" name="visibility">
              {thread.allowedVisibilities.map((visibility) => (
                <option key={visibility} value={visibility}>
                  {formatVisibility(visibility)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Add comment
            <textarea
              className="workspace-field mt-2 min-h-24"
              maxLength={2000}
              name="body"
              required
            />
          </label>
          <button className="workspace-action w-fit" type="submit">
            Add comment
          </button>
        </form>
      ) : null}
    </section>
  );
}
