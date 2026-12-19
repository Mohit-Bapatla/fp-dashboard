export default function StudentApplicationWorkspaceLoading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="space-y-6"
      role="status"
    >
      <span className="sr-only">Loading application workspace</span>
      <div className="h-52 motion-safe:animate-pulse rounded-xl border border-border bg-muted/40" />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="h-72 motion-safe:animate-pulse rounded-xl border border-border bg-muted/30 xl:col-span-2" />
        <div className="h-72 motion-safe:animate-pulse rounded-xl border border-border bg-muted/30" />
      </div>
      <div className="h-80 motion-safe:animate-pulse rounded-xl border border-border bg-muted/30" />
    </div>
  );
}
