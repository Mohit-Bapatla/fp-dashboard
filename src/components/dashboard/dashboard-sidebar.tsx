import { ArrowLeftRight, ArrowUpRight } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { Fragment, useEffect, useRef } from "react";

import { BrandMark } from "@/components/shared/brand-mark";
import { roleMeta, roleNavigation, type DashboardRole } from "./role-config";
import styles from "./dashboard.module.css";

function LinkFeedback() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span className={styles.pending} role="status">
      <span className="sr-only">Loading</span>
    </span>
  ) : null;
}

export function DashboardSidebar({
  activeHref,
  elevated,
  mobile = false,
  role,
  roleLabel,
}: {
  activeHref?: string;
  elevated: boolean;
  mobile?: boolean;
  role: DashboardRole;
  roleLabel: string;
}) {
  const navigation = useRef<HTMLElement>(null);
  const Icon = roleMeta[role].icon;
  const items = roleNavigation[role];

  useEffect(() => {
    const container = navigation.current;
    const active = container?.querySelector('[aria-current="page"]');
    if (!container || !active) return;
    // Scroll only the sidebar, never the page's own history position.
    const { top, bottom } = active.getBoundingClientRect();
    const bounds = container.getBoundingClientRect();
    if (top < bounds.top || bottom > bounds.bottom) {
      container.scrollTop += top - bounds.top - container.clientHeight / 3;
    }
  }, [activeHref]);

  return (
    <>
      <div className={styles.brand}>
        <BrandMark className={styles.wordmark} />
      </div>
      <div className={styles.role}>
        <Icon aria-hidden size={16} />
        {roleLabel} dashboard
      </div>
      <nav
        aria-label={`${roleLabel}${mobile ? " mobile" : ""} navigation`}
        className={styles.links}
        ref={navigation}
      >
        {items.map(({ label, href, group, icon: ItemIcon }, index) => (
          <Fragment key={href}>
            {group && group !== items[index - 1]?.group && <p>{group}</p>}
            <Link
              href={href}
              prefetch={false}
              aria-current={activeHref === href ? "page" : undefined}
            >
              <ItemIcon aria-hidden size={17} strokeWidth={1.75} />
              <span>{label}</span>
              <LinkFeedback />
            </Link>
          </Fragment>
        ))}
      </nav>
      <div className={styles.sidebarFoot}>
        {elevated && (
          <Link
            href={role === "admin" ? "/dashboard/staff" : "/dashboard/admin"}
            prefetch={false}
          >
            <ArrowLeftRight aria-hidden size={16} />
            {role === "admin" ? "Staff workspace" : "Admin workspace"}
          </Link>
        )}
        <Link href="/">
          Public website <ArrowUpRight aria-hidden size={16} />
        </Link>
      </div>
    </>
  );
}
