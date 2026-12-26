import { ArrowLeftRight, ArrowUpRight, Search, X } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";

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
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const filter = query.trim().toLowerCase();
  const searchable = role === "admin" || role === "staff";
  const items = roleNavigation[role].filter(
    ({ label, group }) =>
      !filter || `${group ?? ""} ${label}`.toLowerCase().includes(filter),
  );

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
  }, [activeHref, filter]);

  return (
    <>
      <div className={styles.brand}>
        <BrandMark className={styles.wordmark} />
      </div>
      <div className={styles.role}>
        <Icon aria-hidden size={16} />
        {roleLabel} dashboard
      </div>
      {searchable && (
        <div className={styles.search}>
          <Search size={16} aria-hidden />
          <input
            ref={search}
            aria-label="Find a dashboard page"
            placeholder="Find a page"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query) {
                event.preventDefault();
                event.stopPropagation();
                setQuery("");
              }
            }}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear page search"
              onClick={() => {
                setQuery("");
                search.current?.focus();
              }}
            >
              <X size={17} aria-hidden />
            </button>
          )}
          <span role="status" className="sr-only">
            {filter
              ? `${items.length} matching ${items.length === 1 ? "page" : "pages"}`
              : ""}
          </span>
        </div>
      )}
      <nav
        aria-label={`${roleLabel}${mobile ? " mobile" : ""} navigation`}
        className={styles.links}
        ref={navigation}
      >
        {!items.length && (
          <p className={styles.noMatch}>
            No matching pages. Try a different name.
          </p>
        )}
        {items.map(({ label, href, group, icon: ItemIcon }, index) => (
          <Fragment key={href}>
            {group && group !== items[index - 1]?.group && <p>{group}</p>}
            <Link
              href={href}
              onNavigate={() => setQuery("")}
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
