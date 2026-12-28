export default function DashboardLoading() {
  return (
    <div aria-busy="true" aria-live="polite" role="status">
      <p className="sr-only">Loading dashboard.</p>
      <div aria-hidden="true" className="space-y-5 motion-safe:animate-pulse">
        <div className="space-y-3">
          <div className="h-3 w-28 rounded bg-muted" />
          <div className="h-10 w-3/4 max-w-sm rounded-lg bg-muted" />
          <div className="h-4 w-full max-w-xl rounded bg-muted" />
        </div>
        <div className="h-28 rounded-2xl bg-muted" />
        <div className="space-y-4 border-y border-border py-4">
          {[1, 2, 3, 4].map((item) => (
            <div className="h-12 rounded-lg bg-muted/70" key={item} />
          ))}
        </div>
      </div>
    </div>
  );
}
