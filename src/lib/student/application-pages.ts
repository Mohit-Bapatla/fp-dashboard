import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import type { ApplicationOnboardingItemView } from "@/components/onboarding/application-onboarding-list";
import type { InterviewRequestView } from "@/lib/interviews/interviews";
import type { ServiceHourRecordView } from "@/lib/service-hours/service-hours";
import { prisma } from "@/lib/db/prisma";
import {
  defaultPageSize,
  getPagination,
  getPageParam,
  getTotalPages,
} from "@/lib/pagination";
import { workspaceOpportunityAccess } from "@/lib/student/owned-records";
import { readTaskSummaries } from "@/lib/student/task-summary";

type Db = Pick<
  Prisma.TransactionClient,
  "$queryRaw" | "application" | "feedback" | "resume"
>;
type Param = string | string[] | undefined;
export type StudentApplicationParams = {
  page?: Param;
  status?: Param;
  view?: Param;
  application?: Param;
  section?: Param;
  sectionPage?: Param;
  interview?: Param;
  slotsPage?: Param;
};
const sectionSize = { onboarding: 8, hours: 8, interviews: 3, slots: 8 };
export type PanelSection = "onboarding" | "hours" | "interviews";
type SectionPage = ReturnType<typeof pageFor>;
export type StudentPanelPages = Record<PanelSection, SectionPage> & {
  slots: Map<string, SectionPage>;
  totalHours: number;
};
type ApplicationPanels = {
  onboardingItems: ApplicationOnboardingItemView[];
  interviewRequests: InterviewRequestView[];
  serviceHourRecords: ServiceHourRecordView[];
  panels: StudentPanelPages;
};
function pageFor(count: number, requested: Param, size: number) {
  const totalPages = getTotalPages(count, size);
  const page = Math.min(totalPages, getPageParam(requested));
  return { page, totalCount: count, totalPages, skip: (page - 1) * size };
}
type Parent = { id: string };
type Totals = {
  id: string;
  onboardingItems: number;
  serviceHourRecords: number;
  totalHours: number;
  interviewRequests: number;
};
type Target = { id: string; page: SectionPage };
type Interview = Omit<InterviewRequestView, "proposedSlots"> & {
  slotCount: number;
};
type Slot = InterviewRequestView["proposedSlots"][number];
type Row<T> = T & { parent: string };

// Apply LIMIT inside each parent lookup. This keeps a large interview or
// service-hour history from replacing another application's first page.
async function readPanels(
  db: Db,
  studentProfileId: string,
  applications: Parent[],
  params: StudentApplicationParams,
) {
  const byId = new Map<string, ApplicationPanels>();
  const targets: Record<PanelSection | "slots", Target[]> = {
    onboarding: [],
    hours: [],
    interviews: [],
    slots: [],
  };
  if (!applications.length) return byId;
  // Count only the displayed owners. The service total must include all
  // valid hours even when the visible panel contains a single page.
  const totals = await db.$queryRaw<Totals[]>`
    SELECT a.id,
       CASE WHEN a.status='ACCEPTED' THEN
         (SELECT count(*)::int FROM "ApplicationOnboardingItem" x WHERE x."applicationId"=a.id)
       ELSE 0 END AS "onboardingItems",
       (SELECT count(*)::int FROM "InterviewRequest" r WHERE r."applicationId"=a.id) AS "interviewRequests",
       h."serviceHourRecords",h."totalHours"
    FROM "Application" a JOIN "Opportunity" o ON o.id=a."opportunityId"
    CROSS JOIN LATERAL (
       SELECT count(*)::int AS "serviceHourRecords", coalesce(sum(h.hours),0)::float8 AS "totalHours"
       FROM "ServiceHourRecord" h
       WHERE a.status='ACCEPTED' AND h."applicationId"=a.id AND h."studentProfileId"=a."studentProfileId"
         AND h."opportunityId"=a."opportunityId"
    ) h
    WHERE a."studentProfileId"=${studentProfileId} AND a.id=ANY(${applications.map((app) => app.id)}::text[])
      AND (o.visibility='PUBLIC_DIRECTORY' OR (o.visibility='STUDENT_PRIVATE' AND o."studentOwnerProfileId"=${studentProfileId}))`;
  for (const { id, ...counts } of totals) {
    const size = (section: PanelSection, count: number) => {
      const page = pageFor(
        count,
        params.application === id && params.section === section
          ? params.sectionPage
          : undefined,
        sectionSize[section],
      );
      if (count) targets[section].push({ id, page });
      return page;
    };
    byId.set(id, {
      onboardingItems: [],
      serviceHourRecords: [],
      interviewRequests: [],
      panels: {
        onboarding: size("onboarding", counts.onboardingItems),
        hours: size("hours", counts.serviceHourRecords),
        interviews: size("interviews", counts.interviewRequests),
        totalHours: counts.totalHours,
        slots: new Map(),
      },
    });
  }
  const read = async <T>(
    section: keyof typeof targets,
    projection: Prisma.Sql,
  ): Promise<Row<T>[]> => {
    if (!targets[section].length) return [];
    const sources = targets[section].map(
      ({ id, page }) => Prisma.sql`(${id}::text,${page.skip}::int)`,
    );
    const order =
      section === "hours" || section === "interviews"
        ? Prisma.sql`DESC`
        : Prisma.sql`ASC`;
    return db.$queryRaw<Row<T>[]>`SELECT q.id AS parent, child.*
      FROM (VALUES ${Prisma.join(sources)}) AS q(id,start_row)
      ${section === "slots" ? Prisma.sql`JOIN "InterviewRequest" r ON r.id=q.id JOIN "Application" a ON a.id=r."applicationId"` : Prisma.sql`JOIN "Application" a ON a.id=q.id`}
      JOIN "Opportunity" o ON o.id=a."opportunityId"
      JOIN LATERAL (${projection} ORDER BY "orderedAt" ${order},id ASC
        LIMIT ${sectionSize[section]} OFFSET q.start_row) child ON true
      WHERE a."studentProfileId"=${studentProfileId}
        AND (o.visibility='PUBLIC_DIRECTORY' OR (o.visibility='STUDENT_PRIVATE' AND o."studentOwnerProfileId"=${studentProfileId}))
      ORDER BY q.id,child."orderedAt" ${order},child.id ASC`;
  };
  const [items, hours, interviews] = await Promise.all([
    read<ApplicationOnboardingItemView>(
      "onboarding",
      Prisma.sql`
      SELECT "completedAt",description,id,required,"reviewedAt","reviewerNotes",status::text AS status,
        "studentNotes","submittedAt",title,"createdAt" AS "orderedAt"
      FROM "ApplicationOnboardingItem" WHERE "applicationId"=q.id AND a.status='ACCEPTED'`,
    ),
    read<ServiceHourRecordView>(
      "hours",
      Prisma.sql`
      SELECT "certificateNotes","certificateStatus"::text AS "certificateStatus",description,hours,id,
        "verificationNotes","verificationStatus"::text AS "verificationStatus","verifiedAt","updatedAt" AS "orderedAt"
      FROM "ServiceHourRecord" WHERE "applicationId"=q.id AND a.status='ACCEPTED'
        AND "studentProfileId"=${studentProfileId} AND "opportunityId"=a."opportunityId"`,
    ),
    read<Interview>(
      "interviews",
      Prisma.sql`
      SELECT i.id,location,"meetingLink",notes,"selectedSlotId",i.status::text AS status,
        "studentResponseNotes",i."createdAt" AS "orderedAt",
        (SELECT count(*)::int FROM "ProposedInterviewSlot" slot WHERE slot."interviewRequestId"=i.id) AS "slotCount"
      FROM "InterviewRequest" i WHERE i."applicationId"=q.id`,
    ),
  ]);
  for (const item of items) byId.get(item.parent)!.onboardingItems.push(item);
  for (const row of hours) byId.get(row.parent)!.serviceHourRecords.push(row);
  const requests = new Map<string, InterviewRequestView>();
  for (const { parent, slotCount, ...item } of interviews) {
    const data = byId.get(parent)!;
    const requested =
      params.application === parent &&
      params.section === "interviews" &&
      params.interview === item.id
        ? params.slotsPage
        : undefined;
    const page = pageFor(slotCount, requested, sectionSize.slots);
    data.panels.slots.set(item.id, page);
    if (slotCount) targets.slots.push({ id: item.id, page });
    const interview = { ...item, proposedSlots: [] };
    data.interviewRequests.push(interview);
    requests.set(item.id, interview);
  }
  const slots = await read<Slot>(
    "slots",
    Prisma.sql`
    SELECT "endsAt",id,selected,"startsAt","startsAt" AS "orderedAt" FROM "ProposedInterviewSlot" WHERE "interviewRequestId"=q.id`,
  );
  for (const slot of slots) requests.get(slot.parent)!.proposedSlots.push(slot);
  return byId;
}

export async function readStudentApplicationPage(
  {
    studentProfileId,
    userId,
    statusScope,
    params,
    now,
  }: {
    studentProfileId: string;
    userId: string;
    statusScope: ApplicationStatus[] | undefined;
    params: StudentApplicationParams;
    now: Date;
  },
  db: Db = prisma,
) {
  const owner = {
    studentProfileId,
    opportunity: workspaceOpportunityAccess(studentProfileId),
  };
  const statuses = await db.application.groupBy({
    by: ["status"],
    where: owner,
    _count: { _all: true },
  });
  const count = statuses.reduce(
    (n, row) =>
      n +
      (!statusScope || statusScope.includes(row.status) ? row._count._all : 0),
    0,
  );
  const list = pageFor(count, params.page, defaultPageSize);
  const { skip, take } = getPagination(list.page);
  const rows = count
    ? await db.application.findMany({
        where: {
          ...owner,
          ...(statusScope ? { status: { in: statusScope } } : {}),
        },
        orderBy: [
          { submittedAt: "desc" },
          { createdAt: "desc" },
          { id: "asc" },
        ],
        skip,
        take,
        select: {
          id: true,
          status: true,
          statement: true,
          completionPercent: true,
          submittedAt: true,
          createdAt: true,
          resumeId: true,
          opportunity: {
            select: {
              id: true,
              studentOrganizationName: true,
              deadline: true,
              title: true,
              visibility: true,
              organization: { select: { name: true } },
            },
          },
        },
      })
    : [];
  const ids = rows.map((app) => app.id);
  const resumeIds = rows.flatMap(({ resumeId }) =>
    resumeId ? [resumeId] : [],
  );
  const [panels, progress, feedback, resumes] = await Promise.all([
    readPanels(db, studentProfileId, rows, params),
    readTaskSummaries(
      {
        studentProfileId,
        mode: "progress",
        now,
        timezone: "UTC",
        applications: rows.map((row) => ({
          id: row.id,
          canSubmit: false,
          opportunityId: row.opportunity.id,
          completionPercent: row.completionPercent,
        })),
      },
      db,
    ),
    ids.length
      ? db.feedback.findMany({
          where: {
            authorId: userId,
            entityId: { in: ids },
            entityType: "APPLICATION",
            feedbackType: "STUDENT_APPLICATION_EXPERIENCE",
          },
          select: { entityId: true, notes: true, rating: true },
          take: ids.length,
        })
      : [],
    resumeIds.length
      ? db.resume.findMany({
          where: { id: { in: resumeIds }, studentProfileId },
          select: { id: true, fileName: true },
          take: resumeIds.length,
        })
      : [],
  ]);
  const applications = rows.flatMap((row) => {
    const summary = progress.get(row.id);
    const details = panels.get(row.id);
    if (!summary || !details) return [];
    return [
      {
        ...row,
        ...details,
        progress: summary.progress,
        feedback: feedback.find(({ entityId }) => entityId === row.id) ?? null,
        resume: resumes.find(({ id }) => id === row.resumeId) ?? null,
      },
    ];
  });
  return { applications, statuses, list };
}
