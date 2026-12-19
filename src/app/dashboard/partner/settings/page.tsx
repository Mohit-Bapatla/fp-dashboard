import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { AccountSettingsForm } from "@/components/dashboard/account-settings-form";
import { getCurrentPartnerContext } from "@/lib/partner/context";

export default async function PartnerSettingsPage() {
  const { user } = await getCurrentPartnerContext();

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Account settings"
        title="Settings"
        description="Manage your app-level display name and review linked organization access from the organization page."
      />

      <AccountSettingsForm
        email={user.email}
        firstName={user.firstName ?? ""}
        lastName={user.lastName ?? ""}
      />
    </div>
  );
}
