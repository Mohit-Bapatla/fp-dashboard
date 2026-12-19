import { ArrowRight, ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import styles from "./overview.module.css";

export type StatusCounts = Array<{ status: string; _count: { _all: number } }>;

export function countRows(rows: StatusCounts, ...statuses: string[]) {
  return rows.reduce(
    (total, row) =>
      !statuses.length || statuses.includes(row.status)
        ? total + row._count._all
        : total,
    0,
  );
}

export function statusLabel(status: string) {
  return (
    status.charAt(0).toUpperCase() +
    status.slice(1).toLowerCase().replaceAll("_", " ")
  );
}

export function OverviewPanel({
  title,
  href,
  action,
  children,
}: {
  title: string;
  href?: string;
  action?: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <h2 className="workspace-title">{title}</h2>
        {href && (
          <Link href={href} prefetch={false}>
            {action ?? (
              <>
                View all<span className="sr-only"> {title.toLowerCase()}</span>
              </>
            )}{" "}
            <ArrowRight aria-hidden size={15} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function QueueList({
  items,
}: {
  items: Array<{
    label: string;
    count: number;
    href: string;
    icon: LucideIcon;
  }>;
}) {
  return (
    <ul className={styles.queue}>
      {items.map(({ label, count, href, icon: Icon }) => (
        <li key={label}>
          <Link href={href} prefetch={false}>
            <Icon aria-hidden size={17} strokeWidth={1.8} />
            <span>{label}</span>
            <strong data-attention={count > 0 || undefined}>
              {count.toLocaleString("en-US")}
            </strong>
            <ChevronRight aria-hidden size={16} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function StatusBreakdown({
  items,
  empty = "No records yet.",
}: {
  items: StatusCounts;
  empty?: string;
}) {
  const total = countRows(items);
  if (!total) return <p className={styles.empty}>{empty}</p>;

  const ordered = [...items]
    .filter((item) => item._count._all > 0)
    .sort(
      (a, b) =>
        b._count._all - a._count._all || a.status.localeCompare(b.status),
    );
  return (
    <div className={styles.breakdown}>
      <ul>
        {ordered.map(({ status, _count }) => (
          <li key={status}>
            <span>{statusLabel(status)}</span>
            <strong>{_count._all.toLocaleString("en-US")}</strong>
            <div aria-hidden className={styles.bar}>
              <span style={{ width: (_count._all / total) * 100 + "%" }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ActivityList({
  items,
  empty,
}: {
  items: Array<{
    id: string;
    title: string;
    subtitle: string;
    meta: string;
    href?: string;
  }>;
  empty: string;
}) {
  if (!items.length) return <p className={styles.empty}>{empty}</p>;
  return (
    <ul className={styles.activity}>
      {items.map(({ id, title, subtitle, meta, href }) => (
        <li key={id}>
          <div>
            <p>
              {href ? (
                <Link href={href} prefetch={false}>
                  {title}
                </Link>
              ) : (
                title
              )}
            </p>
            <p>{subtitle}</p>
          </div>
          <span>{meta}</span>
        </li>
      ))}
    </ul>
  );
}

export function QuickLinks({
  title,
  items,
}: {
  title: string;
  items: Array<{ label: string; href: string; icon: LucideIcon }>;
}) {
  return (
    <nav aria-label={title} className={styles.tools}>
      <p>{title}</p>
      {items.map(({ label, href, icon: Icon }) => (
        <Link href={href} prefetch={false} key={href}>
          <Icon aria-hidden size={16} strokeWidth={1.8} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
