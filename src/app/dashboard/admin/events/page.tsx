import { EventManagementPage } from "@/app/dashboard/events/event-management-page";
import { assertAdminAccess } from "@/lib/admin/authorization";

export default async function AdminEventsPage() {
  await assertAdminAccess();

  return (
    <EventManagementPage activeHref="/dashboard/admin/events" title="Events" />
  );
}
