import { redirect } from "next/navigation";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import { AuditLogList } from "@/components/admin/audit-log-list";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";
import {
  getPageParam,
  getPagination,
  getTotalPages,
  buildPageHref,
} from "@/lib/pagination";

type AdminAuditLogsPageProps = {
  searchParams: Promise<{
    page?: string | string[];
  }>;
};

export default async function AdminAuditLogsPage({
  searchParams,
}: AdminAuditLogsPageProps) {
  await assertAdminAccess();

  const params = await searchParams;
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  const [auditLogs, totalCount] = await Promise.all([
    prisma.auditLog.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: pagination.skip,
      take: pagination.take,
      select: {
        action: true,
        actor: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        createdAt: true,
        entityId: true,
        entityType: true,
        id: true,
        metadata: true,
      },
    }),
    prisma.auditLog.count(),
  ]);
  const totalPages = getTotalPages(totalCount, pagination.pageSize);
  const pathname = "/dashboard/admin/audit-logs";
  const filters: Record<string, string> = {};
  if (page > totalPages) {
    redirect(
      buildPageHref({ page: totalPages, pathname, searchParams: filters }),
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Platform audit"
        title="Audit Logs"
        description="Search actions recorded for applications, listings, placements, outreach and student profiles."
      />

      <StatGroup label="Audit log stats">
        <StatCard
          helper="All audit records currently stored."
          label="Total events"
          value={totalCount.toString()}
        />
        <StatCard
          helper="Most recent audit records shown on this page."
          label="Displayed"
          value={auditLogs.length.toString()}
        />
      </StatGroup>

      <AuditLogList auditLogs={auditLogs} />
      <PaginationControls
        page={page}
        pathname={pathname}
        searchParams={filters}
        totalCount={totalCount}
        totalPages={totalPages}
      />
    </div>
  );
}
