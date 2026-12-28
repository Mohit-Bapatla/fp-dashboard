import { EmptyState } from "@/components/dashboard/empty-state";
import { ArrowRight, BellRing, Check, CheckCheck, X } from "lucide-react";
import {
  dismissNotification,
  markAllNotificationsRead,
  markNotificationRead,
  openNotification,
} from "@/app/dashboard/notifications/actions";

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
}: NotificationListProps) {
  if (notifications.length === 0) {
    return (
      <EmptyState
        icon={BellRing}
        title="No notifications"
        description="When there’s a new update for you, it will appear here."
      />
    );
  }

  return (
    <section className="workspace-records">
      <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="workspace-title">Recent notifications</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {unreadCount} unread
          </p>
        </div>
        {unreadCount > 0 ? (
          <form action={markAllNotificationsRead}>
            <button className="workspace-secondary" type="submit">
              <CheckCheck aria-hidden="true" className="h-4 w-4" />
              Mark all read
            </button>
          </form>
        ) : null}
      </div>
      <div className="divide-y divide-border">
        {notifications.map((notification) => (
          <article
            className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
            key={notification.id}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  {notification.title}
                </h3>
                {!notification.readAt ? (
                  <span className="rounded-md bg-primary px-2 py-1 text-xs font-medium text-primary-foreground">
                    New
                  </span>
                ) : null}
              </div>
              {notification.body ? (
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {notification.body}
                </p>
              ) : null}
              <p className="mt-2 text-xs font-medium text-muted-foreground">
                {formatDate(notification.createdAt)}
              </p>
            </div>
            {!notification.readAt ? (
              <div className="flex flex-wrap gap-2">
                {notification.actionUrl ? (
                  <OpenNotificationButton
                    notificationId={notification.id}
                    notificationTitle={notification.title}
                    primary
                  />
                ) : null}
                <form action={markNotificationRead}>
                  <input
                    name="notificationId"
                    type="hidden"
                    value={notification.id}
                  />
                  <button
                    aria-label={`Mark ${notification.title} as read`}
                    className="workspace-secondary"
                    type="submit"
                  >
                    <Check aria-hidden="true" className="h-4 w-4" />
                    Mark read
                  </button>
                </form>
                <DismissNotificationButton
                  notificationId={notification.id}
                  notificationTitle={notification.title}
                />
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {notification.actionUrl ? (
                  <OpenNotificationButton
                    notificationId={notification.id}
                    notificationTitle={notification.title}
                  />
                ) : null}
                <DismissNotificationButton
                  notificationId={notification.id}
                  notificationTitle={notification.title}
                />
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function OpenNotificationButton({
  notificationId,
  notificationTitle,
  primary = false,
}: {
  notificationId: string;
  notificationTitle: string;
  primary?: boolean;
}) {
  return (
    <form action={openNotification}>
      <input name="notificationId" type="hidden" value={notificationId} />
      <button
        aria-label={`Open ${notificationTitle}`}
        className={primary ? "workspace-action" : "workspace-secondary"}
        type="submit"
      >
        Open
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </button>
    </form>
  );
}

function DismissNotificationButton({
  notificationId,
  notificationTitle,
}: {
  notificationId: string;
  notificationTitle: string;
}) {
  return (
    <form action={dismissNotification}>
      <input name="notificationId" type="hidden" value={notificationId} />
      <button
        aria-label={`Dismiss ${notificationTitle}`}
        className="workspace-secondary"
        type="submit"
      >
        <X aria-hidden="true" className="h-4 w-4" />
        Dismiss
      </button>
    </form>
  );
}
