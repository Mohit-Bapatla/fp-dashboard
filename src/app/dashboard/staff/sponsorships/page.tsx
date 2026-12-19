import { SponsorshipsManagementPage } from "@/app/dashboard/sponsorships/sponsorships-management-page";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

export default async function StaffSponsorshipsPage() {
  await assertPlacementQueueAccess();

  return (
    <SponsorshipsManagementPage
      activeHref="/dashboard/staff/sponsorships"
      title="Sponsorships"
    />
  );
}
