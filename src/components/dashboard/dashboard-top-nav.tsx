import { Bell } from "lucide-react";
import Link from "next/link";

import { prisma } from "@/lib/db/prisma";
import { loadOptionalWorkflowData } from "@/lib/reliability/workflow-errors";
import { DashboardAccountMenu } from "./dashboard-account-menu";
import type { DashboardRole } from "./role-config";
import styles from "./dashboard.module.css";

export function DashboardAccountLoading() {
  return (
    <div aria-hidden className={styles.account}>
      <span className={styles.accountPlaceholder} />
    </div>
  );
}

export async function DashboardAccount({
  userId,
  role,
}: {
  userId: string;
  role: DashboardRole;
}) {
  const { value: appUser } = await loadOptionalWorkflowData({
    action: "load_dashboard_account",
    route: "/dashboard",
    userId,
    fallback: null,
    load: () =>
      prisma.user.findUnique({
        where: { clerkUserId: userId },
        select: {
          email: true,
          firstName: true,
          lastName: true,
          _count: {
            select: {
              notifications: { where: { dismissedAt: null, readAt: null } },
            },
          },
        },
      }),
  });
  const displayName =
    appUser &&
    ([appUser.firstName, appUser.lastName].filter(Boolean).join(" ") ||
      appUser.email);
  const unreadCount = appUser?._count.notifications;

  return (
    <div className={styles.account}>
      <Link
        aria-label={
          unreadCount ? `${unreadCount} unread notifications` : "Notifications"
        }
        className={styles.bell}
        href="/dashboard/notifications"
        prefetch={false}
      >
        <Bell aria-hidden size={19} />
        {unreadCount ? (
          <span>{unreadCount > 99 ? "99+" : unreadCount}</span>
        ) : null}
      </Link>
      <DashboardAccountMenu
        displayName={displayName || "Account"}
        role={role}
      />
    </div>
  );
}
