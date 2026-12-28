import { Bell } from "lucide-react";
import Link from "next/link";

import styles from "./dashboard.module.css";

export function DashboardNotificationLink({
  unreadCount = 0,
}: {
  unreadCount?: number;
}) {
  const badge = unreadCount > 99 ? "99+" : String(unreadCount);
  const name =
    unreadCount > 99
      ? `${badge} notifications · ${unreadCount.toLocaleString("en-US")} unread`
      : unreadCount
        ? `${badge} unread notification${unreadCount === 1 ? "" : "s"}`
        : "Notifications";

  return (
    <Link
      aria-label={name}
      className={styles.bell}
      href="/dashboard/notifications"
      prefetch={false}
    >
      <Bell aria-hidden size={19} />
      {unreadCount > 0 && <span>{badge}</span>}
    </Link>
  );
}
