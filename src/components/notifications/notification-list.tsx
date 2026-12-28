import { EmptyState } from "@/components/dashboard/empty-state";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { ArrowRight, BellRing, Check, CheckCheck, X } from "lucide-react";
import {
  dismissNotification,
  markAllNotificationsRead,
  markNotificationRead,
  openNotification,
} from "@/app/dashboard/notifications/actions";
import styles from "./notification-list.module.css";

type NotificationListItem = {
  actionUrl: string | null;
  body: string | null;
  createdAt: Date;
  id: string;
  readAt: Date | null;
  title: string;
  type: string;
};

type NotificationListProps = {
  notifications: NotificationListItem[];
  unreadCount: number;
  totalCount: number;
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export function NotificationList({
  notifications,
  unreadCount,
  totalCount,
}: NotificationListProps) {
  if (!notifications.length) {
    return (
      <EmptyState
        icon={BellRing}
        title="No notifications"
        description="When there’s a new update for you, it will appear here."
      />
    );
  }

  return (
    <section className={styles.inbox}>
      <header>
        <h2 aria-live="polite" aria-atomic="true">
          <strong>{unreadCount.toLocaleString("en-US")}</strong> unread
          <span>
            {notifications.length < totalCount
              ? "Showing the latest " +
                notifications.length +
                " of " +
                totalCount.toLocaleString("en-US")
              : totalCount.toLocaleString("en-US") + " total"}
          </span>
        </h2>
        {unreadCount > 0 && (
          <form action={markAllNotificationsRead}>
            <SubmitAction
              pendingLabel="Marking all read…"
              className="workspace-secondary"
            >
              <CheckCheck aria-hidden size={17} />
              Mark all read
            </SubmitAction>
          </form>
        )}
      </header>
      <ol>
        {notifications.map(
          ({ id, title, body, actionUrl, createdAt, readAt }) => (
            <li key={id} data-unread={!readAt || undefined}>
              <div>
                <div className={styles.when}>
                  {!readAt && <span>New</span>}
                  <time dateTime={createdAt.toISOString()}>
                    {formatDate(createdAt)}
                  </time>
                </div>
                <h3>{title}</h3>
                {body && <p>{body}</p>}
                {!actionUrl && (
                  <p className="text-sm text-muted-foreground">
                    No record linked to this update.
                  </p>
                )}
              </div>
              <div className={styles.actions}>
                {actionUrl && (
                  <form action={openNotification}>
                    <input name="notificationId" type="hidden" value={id} />
                    <SubmitAction
                      label={"Open " + title}
                      className="workspace-link"
                      pendingLabel="Opening…"
                    >
                      Open <ArrowRight aria-hidden size={16} />
                    </SubmitAction>
                  </form>
                )}
                {!readAt && (
                  <form action={markNotificationRead}>
                    <input name="notificationId" type="hidden" value={id} />
                    <SubmitAction
                      label={"Mark as read · " + title}
                      className={styles.textButton}
                      pendingLabel="Marking…"
                    >
                      <Check aria-hidden size={16} />
                      Mark as read
                    </SubmitAction>
                  </form>
                )}
                <form action={dismissNotification}>
                  <input name="notificationId" type="hidden" value={id} />
                  <SubmitAction
                    label={"Dismiss " + title}
                    className={styles.textButton}
                    pendingLabel="Dismissing…"
                    review={{
                      heading: "Dismiss this notification?",
                      subject: title,
                      explanation: "This removes it from your inbox.",
                      confirm: "Dismiss",
                      destructive: true,
                    }}
                  >
                    <X aria-hidden size={16} />
                    Dismiss
                  </SubmitAction>
                </form>
              </div>
            </li>
          ),
        )}
      </ol>
    </section>
  );
}
