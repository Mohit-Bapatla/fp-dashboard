"use client";

import { ChevronRight, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { BrandMark } from "@/components/shared/brand-mark";
import type { AppRole } from "@/lib/auth/roles";
import { DashboardMobileNavigation } from "./dashboard-mobile-navigation";
import { DashboardSidebar } from "./dashboard-sidebar";
import {
  activeDashboardItem,
  dashboardRoleForPath,
  roleMeta,
} from "./role-config";
import styles from "./dashboard.module.css";

type DashboardShellProps = {
  sessionRole: AppRole;
  account: ReactNode;
  children: ReactNode;
};

export function DashboardShell(props: DashboardShellProps) {
  return <DashboardFrame {...props} pathname={usePathname()} />;
}

export function DashboardFrame({
  sessionRole,
  account,
  children,
  pathname,
}: DashboardShellProps & { pathname: string }) {
  const role = dashboardRoleForPath(sessionRole, pathname);
  const activeItem = activeDashboardItem(role, pathname);
  const [collapsed, setCollapsed] = useState(false);
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const elevated = sessionRole === "ADMIN" || sessionRole === "SUPER_ADMIN";
  const roleLabel =
    sessionRole === "SUPER_ADMIN" && role === "admin"
      ? "Super admin"
      : roleMeta[role].label;
  const navProps = { activeHref: activeItem?.href, elevated, role, roleLabel };
  const toggleLabel = collapsed
    ? "Show dashboard navigation"
    : "Hide dashboard navigation";

  return (
    <div className={`fp-studio ${styles.workspace}`}>
      <a className={styles.skip} href="#dashboard-content">
        Skip to dashboard content
      </a>
      <aside
        id="workspace-sidebar"
        aria-label="Dashboard sidebar"
        className={styles.sidebar}
        hidden={collapsed}
      >
        <DashboardSidebar key={role} {...navProps} />
      </aside>
      <div className={styles.page}>
        <header className={styles.toolbar}>
          <div className={styles.barInner}>
            <button
              aria-controls="workspace-sidebar"
              aria-expanded={!collapsed}
              aria-label={toggleLabel}
              title={toggleLabel}
              className={styles.sidebarToggle}
              type="button"
              onClick={() => setCollapsed((value) => !value)}
            >
              <ToggleIcon aria-hidden size={20} />
            </button>
            <DashboardMobileNavigation
              key={pathname}
              workspaceLabel={roleLabel}
            >
              <DashboardSidebar {...navProps} mobile />
            </DashboardMobileNavigation>
            <BrandMark className={styles.mobileMark} compact />
            <div className={styles.breadcrumb}>
              <Link href={`/dashboard/${role}`} prefetch={false}>
                {roleLabel}
              </Link>
              <ChevronRight aria-hidden size={14} />
              <span>
                {pathname === "/dashboard/student/onboarding"
                  ? "Your profile"
                  : (activeItem?.label ?? "Dashboard")}
              </span>
            </div>
            {account}
          </div>
        </header>
        <main className={styles.content} id="dashboard-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
