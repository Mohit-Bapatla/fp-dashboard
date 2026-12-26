import { DashboardLoadingState } from "@/components/dashboard/loading-state";
export default function SavedOpportunitiesLoading() {
  return (
    <DashboardLoadingState label="Loading saved opportunities">
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="h-12 w-3/5 rounded-xl bg-muted xl:col-span-2 motion-safe:animate-pulse" />
        {[0, 1].map((index) => (
          <div
            className="workspace-panel space-y-5 motion-safe:animate-pulse"
            key={index}
          >
            <div className="flex justify-between">
              <div className="size-12 rounded-full bg-muted" />
              <div className="h-11 w-24 rounded-full bg-muted" />
            </div>
            <div className="h-6 w-3/5 rounded-lg bg-muted" />
            <div className="h-10 rounded-lg bg-muted" />
            <div className="h-36 rounded-lg bg-muted" />
            <div className="h-11 w-2/5 rounded-full bg-muted" />
          </div>
        ))}
      </div>
    </DashboardLoadingState>
  );
}
