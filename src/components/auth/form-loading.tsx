export function AccountFormLoading() {
  return (
    <div aria-busy="true" role="status" className="space-y-6 text-center">
      <span className="sr-only">Loading the secure account form…</span>
      <div aria-hidden className="space-y-5 motion-safe:animate-pulse">
        <div className="mx-auto h-10 w-2/3 rounded-lg bg-muted" />
        <div className="mx-auto h-4 w-1/2 rounded-md bg-muted" />
        <div className="mt-8 h-12 rounded-full border border-border" />
        <div className="mx-auto h-4 w-10 rounded-md bg-muted" />
        <div className="h-4 w-28 rounded-md bg-muted" />
        <div className="h-12 rounded-xl border border-border" />
        <div className="h-12 rounded-full bg-muted" />
      </div>
    </div>
  );
}
