import { StaffOverview } from "@/components/dashboard/staff-overview";
import { prisma } from "@/lib/db/prisma";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";
import { visibleOutreachTaskScope } from "./task-scope";

export default async function StaffDashboardPage() {
  const { userId } = await assertPlacementQueueAccess();
  const now = new Date();
  const assignedTo = { clerkUserId: userId };
  const due = {
    ...visibleOutreachTaskScope,
    dueAt: { lte: now },
    status: { not: "COMPLETED" as const },
  };
  const [
    placements,
    tasks,
    partners,
    contacts,
    dueContacts,
    dueTasks,
    mine,
    myOverdue,
  ] = await Promise.all([
    prisma.placementRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.outreachTask.groupBy({
      by: ["status"],
      where: visibleOutreachTaskScope,
      _count: { _all: true },
    }),
    prisma.partnerOrganization.count({ where: { isSystemPlaceholder: false } }),
    prisma.outreachContact.count({
      where: { organization: { isSystemPlaceholder: false } },
    }),
    prisma.outreachContact.count({
      where: {
        nextFollowUpAt: { lte: now },
        organization: { isSystemPlaceholder: false },
      },
    }),
    prisma.outreachTask.count({ where: due }),
    prisma.outreachTask.groupBy({
      by: ["status"],
      where: { ...visibleOutreachTaskScope, assignedTo },
      _count: { _all: true },
    }),
    prisma.outreachTask.count({ where: { ...due, assignedTo } }),
  ]);

  return (
    <StaffOverview
      {...{
        placements,
        tasks,
        partners,
        contacts,
        dueContacts,
        dueTasks,
        mine,
        myOverdue,
      }}
    />
  );
}
