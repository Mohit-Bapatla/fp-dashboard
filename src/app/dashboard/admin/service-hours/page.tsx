import Link from "next/link";
import { redirect } from "next/navigation";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import {
  buildPageHref,
  getPageParam,
  getPagination,
  getTotalPages,
} from "@/lib/pagination";
import { formatServiceHourStatus } from "@/lib/service-hours/service-hours";
import {
  certificateOptions,
  verificationOptions,
  serviceHourDirectoryScope,
  serviceHourFilters,
  summarizeServiceHours,
  type ServiceHourSearch,
} from "./filters";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { ServiceHourPanel } from "@/components/service-hours/service-hour-panel";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";

function getStudentName(record: {
  studentProfile: {
    user: {
      email: string;
      firstName: string | null;
      lastName: string | null;
    };
  };
}) {
  const { email, firstName, lastName } = record.studentProfile.user;
  const name = [firstName, lastName].filter(Boolean).join(" ");

  return name || email;
}

const pathname = "/dashboard/admin/service-hours";

export default async function AdminServiceHoursPage({
  searchParams,
}: {
  searchParams: Promise<ServiceHourSearch>;
}) {
  await assertAdminAccess();
  const params = await searchParams;
  const { certificate, verification, filters, where } =
    serviceHourFilters(params);
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  if (
    !Number.isSafeInteger(pagination.skip) ||
    pagination.skip > 2_147_483_647
  ) {
    redirect(buildPageHref({ page: 1, pathname, searchParams: filters }));
  }

  const [records, groups] = await Promise.all([
    prisma.serviceHourRecord.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      skip: pagination.skip,
      take: pagination.take,
      select: {
        applicationId: true,
        certificateNotes: true,
        certificateStatus: true,
        description: true,
        hours: true,
        id: true,
        verificationNotes: true,
        verificationStatus: true,
        verifiedAt: true,
        opportunity: {
          select: {
            title: true,
          },
        },
        partnerOrganization: {
          select: {
            name: true,
          },
        },
        studentProfile: {
          select: {
            user: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    }),
    prisma.serviceHourRecord.groupBy({
      by: ["certificateStatus", "verificationStatus"],
      where: serviceHourDirectoryScope,
      _count: { _all: true },
      _sum: { hours: true },
    }),
  ]);
  const { total, pendingCertificates, verifiedHours, matching } =
    summarizeServiceHours(groups, filters);
  const totalPages = getTotalPages(matching, pagination.pageSize);
  if (page > totalPages)
    redirect(
      buildPageHref({ page: totalPages, pathname, searchParams: filters }),
    );
  const redirectTo = buildPageHref({ page, pathname, searchParams: filters });
  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Service hours"
        title="Service Hours and Certificates"
        description="Find a record, review the hours a partner reported and update its certificate status."
      />

      <StatGroup>
        <StatCard
          href={pathname}
          helper="All service hour records"
          label="Records"
          value={total.toLocaleString("en-US")}
        />
        <StatCard
          href={pathname + "?certificate=PENDING_APPROVAL"}
          helper="Awaiting a decision"
          label="Pending certificates"
          value={pendingCertificates.toString()}
        />
        <StatCard
          href={pathname + "?verification=VERIFIED"}
          helper="Across the platform"
          label="Verified hours"
          value={verifiedHours.toLocaleString("en-US")}
        />
      </StatGroup>

      <form className="workspace-panel workspace-filters">
        <label className="text-sm font-medium">
          Certificate status
          <select
            name="certificate"
            className="workspace-field mt-2"
            defaultValue={certificate ?? ""}
          >
            <option value="">All certificates</option>
            {certificateOptions.map((value) => (
              <option value={value} key={value}>
                {formatServiceHourStatus(value)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Hours verification
          <select
            name="verification"
            className="workspace-field mt-2"
            defaultValue={verification ?? ""}
          >
            <option value="">All records</option>
            {verificationOptions.map((value) => (
              <option value={value} key={value}>
                {formatServiceHourStatus(value)}
              </option>
            ))}
          </select>
        </label>
        <div>
          <button className="workspace-action" type="submit">
            Apply filters
          </button>
          <Link
            className="workspace-secondary"
            href={pathname}
            prefetch={false}
          >
            Clear
          </Link>
        </div>
      </form>
      <h2 className="workspace-title">
        {matching.toLocaleString("en-US")}{" "}
        {matching === 1 ? "record" : "records"}
      </h2>
      <div className="grid gap-3">
        {records.length > 0 ? (
          records.map((record) => (
            <details
              className="workspace-panel workspace-disclosure"
              key={record.id}
            >
              <summary>
                <span className="min-w-0 flex-1 basis-48">
                  <strong>{getStudentName(record)}</strong>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {record.opportunity.title} ·{" "}
                    {record.partnerOrganization.name}
                  </span>
                </span>
                <span className="flex-1 basis-40 text-sm">
                  {record.hours} hours ·{" "}
                  {formatServiceHourStatus(record.verificationStatus)}
                </span>
                <span
                  className={
                    record.certificateStatus === "PENDING_APPROVAL"
                      ? "workspace-badge workspace-flag"
                      : "workspace-badge workspace-info"
                  }
                >
                  {formatServiceHourStatus(record.certificateStatus)}
                </span>
              </summary>
              <ServiceHourPanel
                applicationId={record.applicationId}
                mode="admin"
                records={[record]}
                redirectTo={redirectTo}
              />
            </details>
          ))
        ) : (
          <section className="rounded-lg border border-dashed border-border bg-background p-8 text-sm leading-6 text-muted-foreground">
            {certificate || verification
              ? "No records match the selected filters."
              : "Service hour records will appear after a partner reports a student’s hours."}
          </section>
        )}
      </div>
      <PaginationControls
        page={page}
        pathname={pathname}
        searchParams={filters}
        totalCount={matching}
        totalPages={totalPages}
      />
    </div>
  );
}
