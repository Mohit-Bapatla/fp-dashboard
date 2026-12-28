import type { ReactNode } from "react";
import styles from "./dashboard.module.css";

export function DashboardLoadingState({
  label,
  children,
}: {
  label: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.loading}>
      <h1>
        <span role="status">{label}</span>
      </h1>
      <div aria-hidden="true" aria-busy="true">
        {children ?? (
          <>
            <div className="mb-6 h-10 w-2/3 max-w-lg rounded-md bg-muted" />
            <div className="mb-6 h-24 rounded-xl bg-[var(--fp-sage)]" />
            {[0, 1, 2].map((key) => (
              <div key={key} className="border-t border-border py-5">
                <div className="h-5 w-1/3 rounded bg-muted" />
                <div className="mt-3 h-3 w-4/5 rounded bg-muted" />
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
