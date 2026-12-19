import { EventManagementPage } from "@/app/dashboard/events/event-management-page";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

export default async function StaffEventsPage() {
  await assertPlacementQueueAccess();

  return (
    <EventManagementPage
      activeHref="/dashboard/staff/events"
      title="Staff Events"
    />
  );
}
