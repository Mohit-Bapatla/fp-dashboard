import "server-only";

import type { StudentApplicationTaskListItem } from "@/components/student/student-application-task-list";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  databaseCalendarDateKey,
  getStudentCalendarWindow,
} from "@/lib/notifications/reminder-schedule";
import {
  defaultPageSize,
  getPagination,
  getTotalPages,
} from "@/lib/pagination";
import {
  groupOrderedApplicationTasks,
  type TaskFilterInput,
} from "@/lib/student/application-tasks";

const complete = Prisma.sql`t.status IN ('COMPLETE','SKIPPED')`;
// Due date alone orders the four open calendar sections. Match the in-memory
// priority rules and use the database's collation and ID to break final ties.
// Never re-sort individual pages independently after taking their boundaries.
export function taskPriorityOrder(includeCreatedAt = true) {
  return Prisma.sql`t."dueAt" ASC NULLS LAST,
  t.required DESC, (t.status='BLOCKED') DESC, t."sortOrder" ASC,
  ${includeCreatedAt ? Prisma.sql`t."createdAt" ASC,` : Prisma.empty} t.label ASC, t.id ASC`;
}
const ordering = Prisma.sql`(${complete}) ASC,
  CASE WHEN ${complete} THEN coalesce(t."completedAt",t."updatedAt") END DESC,
  ${taskPriorityOrder()}`;

function matches(filters: TaskFilterInput, now: Date, timezone: string) {
  const clauses = [Prisma.sql`true`];
  if (filters.applicationId)
    clauses.push(Prisma.sql`t."applicationId"=${filters.applicationId}`);
  if (filters.type) clauses.push(Prisma.sql`t.type::text=${filters.type}`);
  if (filters.completion === "OPEN")
    clauses.push(Prisma.sql`NOT (${complete})`);
  if (filters.completion === "COMPLETED") clauses.push(complete);
  if (filters.completion === "BLOCKED")
    clauses.push(Prisma.sql`t.status='BLOCKED'`);
  if (filters.due && filters.due !== "ALL") {
    const { start, end } = getStudentCalendarWindow(now, timezone);
    const today = databaseCalendarDateKey(start);
    const weekEnd = databaseCalendarDateKey(end);
    clauses.push(Prisma.sql`NOT (${complete})`);
    const buckets = {
      OVERDUE: Prisma.sql`t."dueAt"<${today}::date`,
      TODAY: Prisma.sql`t."dueAt"=${today}::date`,
      THIS_WEEK: Prisma.sql`t."dueAt">${today}::date AND t."dueAt"<=${weekEnd}::date`,
      LATER: Prisma.sql`(t."dueAt" IS NULL OR t."dueAt">${weekEnd}::date)`,
    };
    clauses.push(buckets[filters.due]);
  }
  return Prisma.join(clauses, " AND ");
}

type Request = {
  studentProfileId: string;
  timezone: string;
  now: Date;
  page: number;
} & (
  | { filters: TaskFilterInput; workspace?: never }
  | { workspace: { applicationId: string; target?: string }; filters?: never }
);

export async function readStudentTaskPage(
  {
    studentProfileId,
    filters,
    workspace,
    timezone,
    now,
    page: requested,
  }: Request,
  db: Pick<Prisma.TransactionClient, "$queryRaw"> = prisma,
) {
  const target =
    typeof workspace?.target === "string" &&
    workspace.target.length <= 256 &&
    !workspace.target.includes("\0")
      ? workspace.target
      : null;
  const condition = matches(filters ?? {}, now, timezone);
  const scope = Prisma.sql`FROM "ApplicationChecklistItem" t
    JOIN "Application" a ON t."applicationId"=a.id
    JOIN "Opportunity" o ON o.id=a."opportunityId"
    WHERE a."studentProfileId"=${studentProfileId}
    AND (o.visibility='PUBLIC_DIRECTORY' OR (o.visibility='STUDENT_PRIVATE' AND o."studentOwnerProfileId"=${studentProfileId}))
    ${workspace ? Prisma.sql`AND a.id=${workspace.applicationId}` : Prisma.empty}`;
  // A deep link locates its task within the same owned application. Other
  // pages do not have to rank the full result to calculate their count.
  const position = target
    ? Prisma.sql`row_number() OVER (ORDER BY ${ordering})`
    : Prisma.sql`0`;
  const [counts] = await db.$queryRaw<
    { total: number; matched: number; position: number | null }[]
  >`
    SELECT count(*)::int AS total,count(*) FILTER(WHERE matched)::int AS matched,
      max(position) FILTER(WHERE id=${target}::text)::int AS position
    FROM (SELECT t.id,${position} AS position,(${condition}) AS matched ${scope}) counted`;
  const totalPages = getTotalPages(counts.matched);
  const selected = counts.position
    ? Math.ceil(counts.position / defaultPageSize)
    : requested;
  const { page, take, skip } = getPagination(Math.min(totalPages, selected));
  const items = !counts.matched
    ? []
    : await db.$queryRaw<StudentApplicationTaskListItem[]>`
    SELECT t.id,t."applicationId",a.status::text AS "applicationStatus",t."completedAt",
      t."createdAt",t.description,t."dueAt",a."opportunityId",o.title AS "opportunityTitle",
      coalesce(o."studentOrganizationName",(SELECT name FROM "PartnerOrganization" WHERE id=o."organizationId")) AS "organizationName",
      t.required,t."sortOrder",t.source,t.status::text AS status,t."studentControlled",t.label AS title,
      t.type::text AS type,t."updatedAt"
    ${scope} AND (${condition})
    ORDER BY ${ordering} LIMIT ${take} OFFSET ${skip}`;
  return {
    page,
    totalPages,
    totalCount: counts.matched,
    totalTasks: counts.total,
    visible: items.length,
    groups: groupOrderedApplicationTasks(items, now, timezone),
  };
}
