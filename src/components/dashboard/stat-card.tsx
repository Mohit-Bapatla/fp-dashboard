import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Children, type ReactNode } from "react";
import type { DashboardStat } from "./role-config";
import styles from "./dashboard.module.css";

export function StatGroup({
  label,
  children,
  compact,
}: {
  label?: string;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className={styles.stats}
      data-count={Children.count(children)}
      data-compact={compact || undefined}
    >
      {children}
    </section>
  );
}

export function StatCard({ label, value, helper, href }: DashboardStat) {
  const metric = (
    <>
      <span className={styles.metricLabel}>
        {label}
        {href && <ArrowUpRight aria-hidden size={15} />}
      </span>
      <strong
        className={styles.metricValue}
        data-long={value.length > 8 || undefined}
      >
        {value}
      </strong>
      {helper && <span className={styles.metricDetail}>{helper}</span>}
    </>
  );

  return href ? (
    <Link href={href} prefetch={false} className={styles.metric}>
      {metric}
    </Link>
  ) : (
    <div className={styles.metric}>{metric}</div>
  );
}
