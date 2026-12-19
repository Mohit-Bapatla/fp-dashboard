export default function StudentTasksLoading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="space-y-6"
      role="status"
    >
      <span className="sr-only">Loading application tasks</span>
      <div className="h-48 motion-safe:animate-pulse rounded-xl border border-border bg-muted/40" />
      <div className="h-52 motion-safe:animate-pulse rounded-xl border border-border bg-muted/30" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-64 motion-safe:animate-pulse rounded-xl border border-border bg-muted/30" />
        <div className="h-64 motion-safe:animate-pulse rounded-xl border border-border bg-muted/30" />
      </div>
    </div>
  );
}
