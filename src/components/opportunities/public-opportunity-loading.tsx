import { DashboardLoadingState } from "@/components/dashboard/loading-state";
import styles from "./directory.module.css";

export function PublicOpportunityDirectorySkeleton() {
  return (
    <div className="fp-studio">
      <DashboardLoadingState label="Loading opportunities">
        <div
          className={`${styles.directory} ${styles.placeholder}`}
          data-scope="student"
          data-view="list"
        >
          <div className={styles.toolbar}>
            <div className={styles.search} />
            <div className={styles.openSheet} />
          </div>
          <div className={styles.sidebar}>
            <div className={styles.filterTitle} />
            <div className={styles.fields}>
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          </div>
          <div className={styles.results}>
            <div className={styles.heading} />
            <div className={styles.content}>
              {[1, 2, 3].map((row) => (
                <div className={styles.loadingRow} key={row}>
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              ))}
            </div>
          </div>
        </div>
      </DashboardLoadingState>
    </div>
  );
}
