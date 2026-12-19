import { visibleOutreachTaskScope } from "../task-scope";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import {
  NewOutreachTaskForm,
  StaffOutreachTaskList,
  type StaffOutreachTaskItem,
} from "@/components/staff/staff-outreach-task-list";
import { Prisma } from "@/generated/prisma/client";
import type { OutreachTaskStatus } from "@/generated/prisma/enums";
import { getRecordCommentThread } from "@/lib/comments/record-comments";
import { prisma } from "@/lib/db/prisma";
import { getPageParam, getPagination, getTotalPages } from "@/lib/pagination";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";
import {
  formatEnumLabel,
  isOutreachTaskStatus,
  outreachTaskStatusOptions,
} from "@/lib/staff/crm-validation";

type StaffOutreachPageProps = {
  searchParams: Promise<{
    assignedToId?: string;
    organizationId?: string;
    page?: string;
    q?: string;
    status?: string;
  }>;
};

export default async function StaffOutreachPage({
  searchParams,
}: StaffOutreachPageProps) {
  await assertPlacementQueueAccess();

  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  const status =
    params.status && isOutreachTaskStatus(params.status) ? params.status : "";
  const [organizations, contacts, staffUsers, placementRequests] =
    await Promise.all([
      prisma.partnerOrganization.findMany({
        where: { isSystemPlaceholder: false },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.outreachContact.findMany({
        where: { organization: { isSystemPlaceholder: false } },
        orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
        select: {
          id: true,
          firstName: true,
          lastName: true,
          organizationId: true,
          organization: { select: { name: true } },
        },
      }),
      prisma.user.findMany({
        where: { role: { in: ["STAFF", "ADMIN", "SUPER_ADMIN"] } },
        orderBy: [{ firstName: "asc" }, { email: "asc" }],
        select: { id: true, email: true, firstName: true, lastName: true },
      }),
      prisma.placementRequest.findMany({
        where: { status: { notIn: ["PLACED", "CLOSED"] } },
        orderBy: { updatedAt: "desc" },
        take: 100,
        select: {
          id: true,
          title: true,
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
    ]);
  const organizationIds = new Set(organizations.map((org) => org.id));
  const staffIds = new Set(staffUsers.map((user) => user.id));
  const organizationId =
    params.organizationId && organizationIds.has(params.organizationId)
      ? params.organizationId
      : "";
  const assignedToId =
    params.assignedToId && staffIds.has(params.assignedToId)
      ? params.assignedToId
      : "";
  const where: Prisma.OutreachTaskWhereInput = {
    ...visibleOutreachTaskScope,
  };

  if (query) {
    where.OR = [
      { title: { contains: query } },
      { description: { contains: query } },
      { notes: { contains: query } },
      { partnerOrganization: { name: { contains: query } } },
      { contact: { firstName: { contains: query } } },
      { contact: { lastName: { contains: query } } },
    ];
  }

  if (status) {
    where.status = status as OutreachTaskStatus;
  }

  if (organizationId) {
    where.partnerOrganizationId = organizationId;
  }

  if (assignedToId) {
    where.assignedToId = assignedToId;
  }

  const [tasks, totalCount, filteredCount, dueCount, blockedCount] =
    await Promise.all([
      prisma.outreachTask.findMany({
        where,
        orderBy: [{ dueAt: "asc" }, { updatedAt: "desc" }],
        skip: pagination.skip,
        take: pagination.take,
        select: {
          id: true,
          assignedToId: true,
          assignedTo: {
            select: { id: true, email: true, firstName: true, lastName: true },
          },
          completedAt: true,
          contactId: true,
          contact: { select: { firstName: true, lastName: true } },
          description: true,
          dueAt: true,
          notes: true,
          partnerOrganizationId: true,
          partnerOrganization: { select: { name: true } },
          placementRequestId: true,
          placementRequest: { select: { title: true } },
          priority: true,
          status: true,
          title: true,
        },
      }),
      prisma.outreachTask.count({ where: visibleOutreachTaskScope }),
      prisma.outreachTask.count({
        where,
      }),
      prisma.outreachTask.count({
        where: {
          ...visibleOutreachTaskScope,
          dueAt: { lte: new Date() },
          status: { not: "COMPLETED" },
        },
      }),
      prisma.outreachTask.count({
        where: { ...visibleOutreachTaskScope, status: "BLOCKED" },
      }),
    ]);
  const totalPages = getTotalPages(filteredCount, pagination.pageSize);
  const redirectParams = new URLSearchParams();

  if (query) redirectParams.set("q", query);
  if (status) redirectParams.set("status", status);
  if (organizationId) redirectParams.set("organizationId", organizationId);
  if (assignedToId) redirectParams.set("assignedToId", assignedToId);

  const redirectTo = redirectParams.toString()
    ? `/dashboard/staff/outreach?${redirectParams}`
    : "/dashboard/staff/outreach";
  const tasksWithThreads = await Promise.all(
    tasks.map(async (task) => ({
      ...task,
      commentThread: await getRecordCommentThread({
        entityId: task.id,
        entityType: "OUTREACH_TASK",
      }),
    })),
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Outreach pipeline"
        title="Outreach Tasks"
        description="Manage partner follow-ups, relationship tasks, due dates, assignees, notes, and optional placement request links."
      >
        <Link
          prefetch={false}
          className="workspace-secondary"
          href="/dashboard/staff/outreach/assistant"
        >
          Open assistant
        </Link>
      </DashboardHeading>

      <StatGroup>
        <StatCard
          helper="All outreach task records."
          label="Tasks"
          value={totalCount.toString()}
        />
        <StatCard
          helper="Open tasks due today or earlier."
          label="Due"
          value={dueCount.toString()}
        />
        <StatCard
          helper="Tasks currently blocked."
          label="Blocked"
          value={blockedCount.toString()}
        />
      </StatGroup>

      <section className="workspace-panel">
        <form className="workspace-filters">
          <label className="text-sm font-medium text-foreground">
            Search
            <input
              className="workspace-field mt-2"
              defaultValue={query}
              name="q"
              placeholder="Search title, notes, organization, or contact"
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Status
            <select
              className="workspace-field mt-2"
              defaultValue={status}
              name="status"
            >
              <option value="">Any status</option>
              {outreachTaskStatusOptions.map((option) => (
                <option key={option} value={option}>
                  {formatEnumLabel(option)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Organization
            <select
              className="workspace-field mt-2"
              defaultValue={organizationId}
              name="organizationId"
            >
              <option value="">All organizations</option>
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Assignee
            <select
              className="workspace-field mt-2"
              defaultValue={assignedToId}
              name="assignedToId"
            >
              <option value="">Anyone</option>
              {staffUsers.map((staffUser) => (
                <option key={staffUser.id} value={staffUser.id}>
                  {[staffUser.firstName, staffUser.lastName]
                    .filter(Boolean)
                    .join(" ") || staffUser.email}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-3">
            <button className="workspace-action" type="submit">
              Apply
            </button>
            <Link
              prefetch={false}
              className="workspace-secondary"
              href="/dashboard/staff/outreach"
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      <NewOutreachTaskForm
        contacts={contacts}
        organizations={organizations}
        placementRequests={placementRequests}
        redirectTo={redirectTo}
        staffUsers={staffUsers}
      />
      <StaffOutreachTaskList
        contacts={contacts}
        organizations={organizations}
        placementRequests={placementRequests}
        redirectTo={redirectTo}
        staffUsers={staffUsers}
        tasks={tasksWithThreads as StaffOutreachTaskItem[]}
      />
      <PaginationControls
        page={page}
        pathname="/dashboard/staff/outreach"
        searchParams={{
          ...(query ? { q: query } : {}),
          ...(status ? { status } : {}),
          ...(organizationId ? { organizationId } : {}),
          ...(assignedToId ? { assignedToId } : {}),
        }}
        totalCount={filteredCount}
        totalPages={totalPages}
      />
    </div>
  );
}
