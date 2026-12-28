import "server-only";
import { Prisma, type ProgramEvent } from "@/generated/prisma/client";
import type { EventRegistrationStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db/prisma";
import { getPageParam, getPagination, getTotalPages } from "@/lib/pagination";

type PageValue = string | string[] | undefined;
type EventCard = Pick<
  ProgramEvent,
  | "id"
  | "title"
  | "description"
  | "location"
  | "registrationDeadline"
  | "capacity"
  | "eventType"
  | "status"
  | "startAt"
> & {
  registrationId: string | null;
  registrationStatus: EventRegistrationStatus | null;
  occupied: number;
};
function range(totalCount: number, requested: PageValue) {
  const totalPages = getTotalPages(totalCount);
  return {
    ...getPagination(Math.min(totalPages, getPageParam(requested))),
    totalCount,
    totalPages,
  };
}

export async function readStudentEvents(
  studentProfileId: string | undefined,
  requested: PageValue,
  now: Date,
  db: Pick<Prisma.TransactionClient, "$queryRaw"> = prisma,
) {
  // A missing profile never matches a registration. Each event has at most
  // one registration for this owner, protected by the composite unique key.
  const published = Prisma.sql`FROM "ProgramEvent" e
    LEFT JOIN "EventRegistration" mine ON mine."eventId"=e.id AND mine."studentProfileId"=${studentProfileId ?? null}::text
    WHERE e.status='PUBLISHED'`;
  const [counts] = await db.$queryRaw<
    { total: number; upcomingCount: number; registeredCount: number }[]
  >`
    SELECT count(*)::int AS total,
      count(*) FILTER(WHERE e."startAt">${now.toISOString()}::timestamp)::int AS "upcomingCount",
      count(*) FILTER(WHERE mine.status IN ('REGISTERED','WAITLISTED','ATTENDED'))::int AS "registeredCount"
    ${published}`;
  const pagination = range(counts.total, requested);
  const events = !counts.total
    ? []
    : await db.$queryRaw<EventCard[]>`
    SELECT e.id,e.title,e.description,e.location,e."registrationDeadline",e.capacity,
      e."eventType"::text AS "eventType",e.status::text AS status,e."startAt",
      mine.id AS "registrationId",mine.status::text AS "registrationStatus",
      CASE WHEN e.capacity IS NULL THEN 0 ELSE (
        SELECT count(*)::int FROM "EventRegistration" registered
         WHERE registered."eventId"=e.id AND registered.status IN ('REGISTERED','ATTENDED')
      ) END AS occupied
    ${published}
    ORDER BY e."startAt" ASC,e.id ASC LIMIT ${pagination.take} OFFSET ${pagination.skip}`;
  return { ...counts, pagination, events };
}

export async function readStudentPlacementRequests(
  studentProfileId: string,
  userId: string,
  requested: PageValue,
  db: Pick<Prisma.TransactionClient, "placementRequest" | "feedback"> = prisma,
) {
  const where = { studentProfileId };
  const counts = await db.placementRequest.groupBy({
    by: ["status"],
    where,
    _count: { _all: true },
  });
  const total = counts.reduce((n, row) => n + row._count._all, 0);
  const closedCount = counts.reduce(
    (n, row) =>
      n + (["PLACED", "CLOSED"].includes(row.status) ? row._count._all : 0),
    0,
  );
  const pagination = range(total, requested);
  const requests = !total
    ? []
    : await db.placementRequest.findMany({
        where,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        skip: pagination.skip,
        take: pagination.take,
        select: {
          id: true,
          availability: true,
          createdAt: true,
          description: true,
          locationPreference: true,
          priority: true,
          remotePreference: true,
          requestedOpportunityTypes: true,
          requestedSpecialties: true,
          status: true,
          title: true,
          updatedAt: true,
          urgency: true,
        },
      });
  const feedback = requests.length
    ? await db.feedback.findMany({
        where: {
          authorId: userId,
          entityId: { in: requests.map((request) => request.id) },
          entityType: "PLACEMENT_REQUEST",
          feedbackType: "STUDENT_PLACEMENT_REQUEST",
        },
        take: requests.length,
        select: { entityId: true, notes: true, rating: true },
      })
    : [];
  return {
    pagination,
    activeCount: total - closedCount,
    closedCount,
    requests: requests.map((request) => ({
      ...request,
      feedback: feedback.find((row) => row.entityId === request.id) ?? null,
    })),
  };
}
