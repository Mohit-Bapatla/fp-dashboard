import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { auth } from "@clerk/nextjs/server";

import { redirect } from "next/navigation";

import Link from "next/link";
import { NotificationList } from "@/components/notifications/notification-list";
import { getRoleFromSessionClaims } from "@/lib/auth/roles";
import { syncCurrentUserFromClerk } from "@/lib/auth/user-sync";
import { prisma } from "@/lib/db/prisma";
import { safeNotificationActionUrl } from "@/lib/notifications/notifications";

export default async function NotificationsPage() {
  const { redirectToSignIn, sessionClaims, userId } = await auth();

  if (!userId) {
    return redirectToSignIn();
  }

  const role = getRoleFromSessionClaims(sessionClaims);
  await syncCurrentUserFromClerk({
    clerkUserId: userId,
    role,
  });

  const user = await prisma.user.findUnique({
    where: {
      clerkUserId: userId,
    },
    select: {
      id: true,
    },
  });

  if (!user) {
    redirect("/dashboard");
  }

  const [notifications, unreadCount, totalCount] = await Promise.all([
    prisma.notification.findMany({
      where: {
        dismissedAt: null,
        userId: user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
      select: {
        actionUrl: true,
        body: true,
        createdAt: true,
        id: true,
        readAt: true,
        title: true,
        type: true,
      },
    }),
    prisma.notification.count({
      where: {
        dismissedAt: null,
        readAt: null,
        userId: user.id,
      },
    }),
    prisma.notification.count({
      where: {
        dismissedAt: null,
        userId: user.id,
      },
    }),
  ]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="Notifications"
        description="Open a linked record or mark an update as read."
      >
        {role === "STUDENT" && (
          <Link
            className="workspace-secondary"
            href="/dashboard/student/settings#reminders"
            prefetch={false}
          >
            Reminder settings
          </Link>
        )}
      </DashboardHeading>
      <NotificationList
        notifications={notifications.map((item) => ({
          ...item,
          actionUrl: safeNotificationActionUrl(item.actionUrl),
        }))}
        totalCount={totalCount}
        unreadCount={unreadCount}
      />
    </div>
  );
}
