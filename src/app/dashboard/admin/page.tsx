import { submittedApplicationScope } from "@/lib/applications/submission";
import { AdminOverview } from "@/components/dashboard/admin-overview";
import { statusLabel } from "@/components/dashboard/overview";
import type { Prisma } from "@/generated/prisma/client";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";

const directory = {
  visibility: "PUBLIC_DIRECTORY",
  organization: { isSystemPlaceholder: false },
} satisfies Prisma.OpportunityWhereInput;

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export default async function AdminDashboardPage() {
  await assertAdminAccess();

  const now = new Date();
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);
  const since = daysAgo(30);
  const lastWeek = daysAgo(7);
  const countSubmissions = (from: Date, until: Date) =>
    prisma.application.count({
      where: {
        ...submittedApplicationScope,
        opportunity: directory,
        submittedAt: { gte: from, lt: until },
      },
    });
  const [
    students,
    activeStudents,
    partnerStatuses,
    pendingCertificates,
    opportunities,
    applications,
    placements,
    recentApplications,
    recentPartners,
    recentOpportunities,
    currentSubmissions,
    previousSubmissions,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({
      where: {
        role: "STUDENT",
        OR: [
          { auditLogs: { some: { createdAt: { gte: since } } } },
          { recommendationEvents: { some: { createdAt: { gte: since } } } },
        ],
      },
    }),
    prisma.partnerOrganization.groupBy({
      by: ["verificationStatus"],
      where: { isSystemPlaceholder: false },
      _count: { _all: true },
    }),
    prisma.serviceHourRecord.count({
      where: {
        certificateStatus: "PENDING_APPROVAL",
        opportunity: directory,
        partnerOrganization: { isSystemPlaceholder: false },
      },
    }),
    prisma.opportunity.groupBy({
      by: ["status"],
      where: directory,
      _count: { _all: true },
    }),
    prisma.application.groupBy({
      by: ["status"],
      where: { ...submittedApplicationScope, opportunity: directory },
      _count: { _all: true },
    }),
    prisma.placementRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.application.findMany({
      where: { ...submittedApplicationScope, opportunity: directory },
      orderBy: [
        { submittedAt: { sort: "desc", nulls: "last" } },
        { createdAt: "desc" },
      ],
      take: 5,
      select: {
        id: true,
        status: true,
        opportunity: {
          select: { title: true, organization: { select: { name: true } } },
        },
        studentProfile: {
          select: {
            user: { select: { email: true, firstName: true, lastName: true } },
          },
        },
      },
    }),
    prisma.partnerOrganization.findMany({
      where: { isSystemPlaceholder: false },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            opportunities: { where: { visibility: "PUBLIC_DIRECTORY" } },
          },
        },
      },
    }),
    prisma.opportunity.findMany({
      where: directory,
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        status: true,
        organization: { select: { name: true } },
      },
    }),
    countSubmissions(lastWeek, now),
    countSubmissions(daysAgo(14), lastWeek),
  ]);
  const partners = partnerStatuses.reduce(
    (sum, row) => sum + row._count._all,
    0,
  );
  const verified =
    partnerStatuses.find((row) => row.verificationStatus === "VERIFIED")?._count
      ._all ?? 0;

  return (
    <AdminOverview
      students={students}
      activeStudents={activeStudents}
      partners={partners}
      unverifiedPartners={partners - verified}
      pendingCertificates={pendingCertificates}
      opportunities={opportunities}
      applications={applications}
      submissions={{
        current: currentSubmissions,
        previous: previousSubmissions,
      }}
      placements={placements}
      recentApplications={recentApplications.map(
        ({ id, status, studentProfile: { user }, opportunity }) => ({
          id,
          title:
            [user.firstName, user.lastName].filter(Boolean).join(" ") ||
            user.email,
          subtitle: `${opportunity.title} · ${opportunity.organization.name}`,
          meta: statusLabel(status),
        }),
      )}
      recentPartners={recentPartners.map(
        ({ id, name, status, createdAt, _count }) => ({
          id,
          title: name,
          subtitle: `${statusLabel(status)} · ${_count.opportunities} ${_count.opportunities === 1 ? "listing" : "listings"}`,
          meta: dateFormatter.format(createdAt),
        }),
      )}
      recentOpportunities={recentOpportunities.map(
        ({ id, title, status, organization }) => ({
          id,
          title,
          subtitle: organization.name,
          meta: statusLabel(status),
          href: `/dashboard/admin/opportunities/${id}/edit`,
        }),
      )}
    />
  );
}
