import type { RecordCommentVisibility } from "@/generated/prisma/enums";
import type { RecordCommentView } from "@/lib/comments/comment-window";

export function formatVisibility(visibility: RecordCommentVisibility) {
  switch (visibility) {
    case "INTERNAL":
      return "Internal";
    case "PARTNER_VISIBLE":
      return "Partner visible";
    case "STUDENT_VISIBLE":
      return "Student visible";
  }
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});
export function CommentEntries({
  comments,
}: {
  comments: RecordCommentView[];
}) {
  return comments.length ? (
    <div className="mt-3 space-y-3">
      {comments.map((comment) => (
        <article
          className="rounded-md border border-border bg-muted/20 p-3"
          key={comment.id}
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {comment.authorName}
            </span>
            <time dateTime={comment.createdAt.toISOString()}>
              {dateFormat.format(comment.createdAt)} UTC
            </time>
            <span className="rounded-md border border-border bg-background px-2 py-0.5">
              {formatVisibility(comment.visibility)}
            </span>
          </div>
          <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
            {comment.body}
          </p>
        </article>
      ))}
    </div>
  ) : (
    <p className="mt-3 rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
      No comments yet.
    </p>
  );
}
