import styles from "./directory.module.css";

export function PublicOpportunityDirectorySkeleton() {
  return (
    <div role="status" aria-busy="true" className="py-4">
      <span className="sr-only">Loading opportunities</span>
      <div className="motion-safe:animate-pulse" aria-hidden="true">
        <div className="h-[54px] rounded-full border border-border bg-muted" />
        <div className="mt-9 grid gap-8 lg:grid-cols-[250px_1fr]">
          <div className="hidden h-[35rem] rounded-2xl bg-muted/70 lg:block" />
          <div>
            <div className="mb-5 h-10 w-2/3 rounded-xl bg-muted" />
            <div className={styles.cards}>
              {[1, 2, 3, 4].map((key) => (
                <div
                  key={key}
                  className="h-[26rem] rounded-3xl border border-border bg-muted/60"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
