import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { AccountSettingsForm } from "@/components/dashboard/account-settings-form";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";

export default async function AdminSettingsPage() {
  const { userId } = await assertAdminAccess();
  const user = await prisma.user.findUniqueOrThrow({
    where: {
      clerkUserId: userId,
    },
    select: {
      email: true,
      firstName: true,
      lastName: true,
    },
  });

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Account settings"
        title="Settings"
        description="Manage the display name used for admin actions and audit context."
      />

      <AccountSettingsForm
        email={user.email}
        firstName={user.firstName ?? ""}
        lastName={user.lastName ?? ""}
      />
    </div>
  );
}
