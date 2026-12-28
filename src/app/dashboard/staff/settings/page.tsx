import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { AccountSettingsForm } from "@/components/dashboard/account-settings-form";
import { prisma } from "@/lib/db/prisma";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

export default async function StaffSettingsPage() {
  const { userId } = await assertPlacementQueueAccess();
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
        description="Update the name your team sees."
      />

      <AccountSettingsForm
        email={user.email}
        firstName={user.firstName ?? ""}
        lastName={user.lastName ?? ""}
      />
    </div>
  );
}
