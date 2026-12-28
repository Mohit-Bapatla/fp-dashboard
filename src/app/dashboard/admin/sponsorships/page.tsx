import { SponsorshipsManagementPage } from "@/app/dashboard/sponsorships/sponsorships-management-page";
import { assertAdminAccess } from "@/lib/admin/authorization";

export default async function AdminSponsorshipsPage() {
  await assertAdminAccess();

  return (
    <SponsorshipsManagementPage
      activeHref="/dashboard/admin/sponsorships"
      title="Sponsorships"
    />
  );
}
