import { redirect } from "next/navigation";
import { RecordTable } from "@/components/dashboard/record-table";
import { statusLabel } from "@/components/dashboard/overview";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { Users } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/dashboard/empty-state";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { Prisma } from "@/generated/prisma/client";
import type { UserRole } from "@/generated/prisma/enums";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";
import {
  getPageParam,
  getPagination,
  getTotalPages,
  buildPageHref,
  getSearchTerm,
} from "@/lib/pagination";

type AdminUsersPageProps = {
  searchParams: Promise<{
    page?: string | string[];
    q?: string | string[];
    role?: string;
    status?: string;
  }>;
};

const roleOptions: UserRole[] = [
  "STUDENT",
  "PARTNER",
  "STAFF",
  "ADMIN",
  "SUPER_ADMIN",
];

function getRoleFilter(value: string | undefined) {
  return value && roleOptions.includes(value as UserRole)
    ? (value as UserRole)
    : "";
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

function formatName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
}) {
  return (
    [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email
  );
}

export default async function AdminUsersPage({
  searchParams,
}: AdminUsersPageProps) {
  await assertAdminAccess();

  const params = await searchParams;
  const query = getSearchTerm(params.q);
  const role = getRoleFilter(params.role);
  const status =
    params.status === "linked" || params.status === "unlinked"
      ? params.status
      : "";
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  const where: Prisma.UserWhereInput = {};
  const andFilters: Prisma.UserWhereInput[] = [];

  if (role) {
    where.role = role;
  }

  if (query) {
    andFilters.push({
      OR: [
        { email: { contains: query, mode: "insensitive" } },
        { firstName: { contains: query, mode: "insensitive" } },
        { lastName: { contains: query, mode: "insensitive" } },
      ],
    });
  }

  if (status === "linked") {
    andFilters.push({
      OR: [
        { studentProfile: { isNot: null } },
        { partnerMemberships: { some: {} } },
      ],
    });
  } else if (status === "unlinked") {
    andFilters.push({
      partnerMemberships: { none: {} },
      studentProfile: { is: null },
    });
  }

  if (andFilters.length > 0) {
    where.AND = andFilters;
  }

  const [users, filteredCount, totalCount, partnerUsersWithoutOrg] =
    await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: pagination.skip,
        take: pagination.take,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          createdAt: true,
          studentProfile: {
            select: {
              id: true,
            },
          },
          partnerMemberships: {
            select: {
              organization: {
                select: {
                  name: true,
                },
              },
            },
            take: 3,
          },
        },
      }),
      prisma.user.count({ where }),
      prisma.user.count(),
      prisma.user.count({
        where: {
          role: "PARTNER",
          partnerMemberships: {
            none: {},
          },
        },
      }),
    ]);
  const totalPages = getTotalPages(filteredCount, pagination.pageSize);
  const pathname = "/dashboard/admin/users";
  const filters: Record<string, string> = {
    ...(query ? { q: query } : {}),
    ...(role ? { role } : {}),
    ...(status ? { status } : {}),
  };
  if (page > totalPages) {
    redirect(
      buildPageHref({ page: totalPages, pathname, searchParams: filters }),
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Account directory"
        title="Users"
        description="Look up accounts, roles and organization links. Filtering leaves account permissions unchanged."
      />

      <StatGroup>
        <StatCard
          helper="All platform accounts"
          label="Users"
          value={totalCount.toString()}
        />
        <StatCard
          helper="Matching your filters"
          label="Filtered"
          value={filteredCount.toString()}
        />
        <StatCard
          helper="Awaiting an organization link"
          href={
            partnerUsersWithoutOrg > 0
              ? "/dashboard/admin/partners?pending=1#link-partners"
              : undefined
          }
          label="Pending partners"
          value={partnerUsersWithoutOrg.toString()}
        />
      </StatGroup>

      <section className="workspace-panel">
        <form
          key={buildPageHref({ page, pathname, searchParams: filters })}
          className="workspace-filters"
        >
          <label className="text-sm font-medium text-foreground">
            Search
            <input
              className="workspace-field mt-2"
              defaultValue={query}
              name="q"
              placeholder="Search name or email"
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Role
            <select
              className="workspace-field mt-2"
              defaultValue={role}
              name="role"
            >
              <option value="">All roles</option>
              {roleOptions.map((option) => (
                <option key={option} value={option}>
                  {statusLabel(option)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Profile or organization
            <select
              className="workspace-field mt-2"
              defaultValue={status}
              name="status"
            >
              <option value="">Any</option>
              <option value="linked">Has either</option>
              <option value="unlinked">Has neither</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-3">
            <button className="workspace-action" type="submit">
              Apply
            </button>
            <Link
              prefetch={false}
              className="workspace-secondary"
              href="/dashboard/admin/users"
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      {users.length > 0 ? (
        <RecordTable
          label="Accounts"
          rows={users}
          columns={[
            {
              label: "Name and email",
              width: "29%",
              render: (user) => (
                <>
                  <strong>{formatName(user)}</strong>
                  {(user.firstName || user.lastName) && <p>{user.email}</p>}
                </>
              ),
            },
            {
              label: "Role",
              width: "8.4rem",
              render: (user) => (
                <span className="workspace-badge workspace-info">
                  {statusLabel(user.role)}
                </span>
              ),
            },
            {
              label: "Student profile",
              width: "9rem",
              render: (user) =>
                user.studentProfile ? "Created" : "Not created",
            },
            {
              label: "Organizations",
              render: (user) => (
                <>
                  {user.partnerMemberships
                    .map(({ organization }) => organization.name)
                    .join(", ") || "Not linked"}
                  {user.partnerMemberships.length === 3 && (
                    <p>Up to three shown</p>
                  )}
                </>
              ),
            },
            {
              label: "Created",
              width: "8.5rem",
              render: (user) => formatDate(user.createdAt),
            },
          ]}
        />
      ) : (
        <EmptyState
          description="No users match the current filters."
          icon={Users}
          title="No users found"
        />
      )}

      <PaginationControls
        page={page}
        pathname={pathname}
        searchParams={filters}
        totalCount={filteredCount}
        totalPages={totalPages}
      />
    </div>
  );
}
