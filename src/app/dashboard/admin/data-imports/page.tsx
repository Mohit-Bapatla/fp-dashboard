import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import { DataImportPanel } from "@/components/admin/data-import-panel";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";

export default async function AdminDataImportsPage() {
  await assertAdminAccess();

  const [stagedStudents, partners, opportunities] = await Promise.all([
    prisma.studentImportRecord.count({
      where: {
        claimedAt: null,
      },
    }),
    prisma.partnerOrganization.count({
      where: { isSystemPlaceholder: false },
    }),
    prisma.opportunity.count({
      where: { visibility: "PUBLIC_DIRECTORY" },
    }),
  ]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="CSV import tools"
        title="Data Imports"
        description="Preview and import existing Future Physicians data from CSV without storing uploaded files or creating fake Clerk users."
      />

      <StatGroup>
        <StatCard
          helper="Imported students waiting for real account login."
          label="Staged students"
          value={stagedStudents.toString()}
        />
        <StatCard
          helper="Partner organization records currently stored."
          label="Partners"
          value={partners.toString()}
        />
        <StatCard
          helper="Opportunity records currently stored."
          label="Opportunities"
          value={opportunities.toString()}
        />
      </StatGroup>

      <DataImportPanel />
    </div>
  );
}
