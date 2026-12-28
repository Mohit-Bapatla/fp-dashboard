import "server-only";

import { Prisma } from "@/generated/prisma/client";
import {
  getAdminOpportunityVolume,
  publicListingSql,
  submittedSql,
} from "@/lib/analytics/opportunity-volume";
import { prisma } from "@/lib/db/prisma";
export const analyticsRanges = ["7d", "30d", "all"] as const;

export type AnalyticsRange = (typeof analyticsRanges)[number];

export type FunnelMetric = {
  label: string;
  rate: number;
  total: number;
  value: number;
};

export type CountMetric = {
  label: string;
  value: number;
};

export type AdvancedAnalytics = {
  applicationFunnel: FunnelMetric[];
  opportunityApplicantCounts: CountMetric[];
  placementFunnel: FunnelMetric[];
  range: AnalyticsRange;
  staffTaskCompletion: CountMetric[];
  studentFunnel: FunnelMetric[];
};

function getCutoff(range: AnalyticsRange) {
  if (range === "all") {
    return null;
  }

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - (range === "7d" ? 7 : 30));

  return cutoff;
}

function inRangeWhere(cutoff: Date | null, field = "createdAt") {
  return cutoff ? { [field]: { gte: cutoff } } : {};
}

function getRate(value: number, total: number) {
  if (total === 0) {
    return 0;
  }

  return Math.round((value / total) * 100);
}

function metric(label: string, value: number, total: number): FunnelMetric {
  return {
    label,
    rate: getRate(value, total),
    total,
    value,
  };
}

function formatDay(value: Date) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
  }).format(value);
}

export function getAnalyticsRange(value: string | undefined): AnalyticsRange {
  return analyticsRanges.includes(value as AnalyticsRange)
    ? (value as AnalyticsRange)
    : "30d";
}

// Same characters as String.trim() in getStudentProfileCompletion. The
// isolated reporting lab compares these counts with the profile helper.
const whitespace =
  "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff";

async function profileFunnel(cutoff: Date | null) {
  const [counts] = await prisma.$queryRaw<
    {
      completed: number;
      withResume: number;
      withSubmission: number;
    }[]
  >`
    SELECT count(*)::int AS completed,
      count(*) FILTER (WHERE EXISTS (
        SELECT FROM "Resume" r WHERE r."studentProfileId" = p.id
      ))::int AS "withResume",
      count(*) FILTER (WHERE EXISTS (
        SELECT FROM "Application" a
        JOIN "Opportunity" o ON o.id = a."opportunityId"
        JOIN "PartnerOrganization" org ON org.id = o."organizationId"
        WHERE a."studentProfileId" = p.id AND ${submittedSql()} AND ${publicListingSql}
      ))::int AS "withSubmission"
    FROM "StudentProfile" p
    WHERE btrim(p.school, ${whitespace}) <> '' AND btrim(p."gradeYear", ${whitespace}) <> ''
      AND btrim(p.city, ${whitespace}) <> '' AND btrim(p.state, ${whitespace}) <> ''
      AND btrim(p.country, ${whitespace}) <> '' AND btrim(p."careerGoals", ${whitespace}) <> ''
      AND cardinality(p."interestedSpecialties") > 0
      AND cardinality(p."opportunityTypes") > 0 AND cardinality(p.availability) > 0
      ${cutoff ? Prisma.sql`AND p."createdAt" >= ${cutoff.toISOString()}::timestamp` : Prisma.empty}`;
  return counts;
}

async function submissionFunnel(cutoff: Date | null) {
  const [counts] = await prisma.$queryRaw<
    {
      submitted: number;
      reviewed: number;
      interview: number;
      accepted: number;
    }[]
  >`
    SELECT count(*)::int AS submitted,
      count(a."reviewedAt")::int AS reviewed,
      count(*) FILTER (WHERE a.status IN ('INTERVIEW', 'ACCEPTED'))::int AS interview,
      count(*) FILTER (WHERE a.status = 'ACCEPTED')::int AS accepted
    FROM "Application" a
    JOIN "Opportunity" o ON o.id = a."opportunityId"
    JOIN "PartnerOrganization" org ON org.id = o."organizationId"
    WHERE ${submittedSql(cutoff)} AND ${publicListingSql}`;
  return counts;
}

// Match the existing month/day chart in the application time zone. Grouping
// in PostgreSQL returns at most 366 buckets, including for the all-time range.
async function taskCompletion(cutoff: Date | null) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return prisma.$queryRaw<{ first: Date; value: number }[]>`
    SELECT min(t."completedAt") AS first, count(*)::int AS value
    FROM "OutreachTask" t
    WHERE t."completedAt" IS NOT NULL
      ${cutoff ? Prisma.sql`AND t."completedAt" >= ${cutoff.toISOString()}::timestamp` : Prisma.empty}
    GROUP BY to_char((t."completedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${zone}, 'MM-DD')
    ORDER BY first`;
}

export async function getAdvancedAnalytics(
  range: AnalyticsRange,
): Promise<AdvancedAnalytics> {
  const cutoff = getCutoff(range);
  const [
    students,
    profiles,
    applications,
    placementRequests,
    assignedPlacementRequests,
    outreachStartedRequests,
    opportunityApplicantCounts,
    completedTasks,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT", ...inRangeWhere(cutoff) } }),
    profileFunnel(cutoff),
    submissionFunnel(cutoff),
    prisma.placementRequest.count({ where: inRangeWhere(cutoff) }),
    prisma.placementRequest.count({
      where: {
        assignedStaffId: { not: null },
        ...inRangeWhere(cutoff, "updatedAt"),
      },
    }),
    prisma.placementRequest.count({
      where: {
        outreachTasks: { some: {} },
        ...inRangeWhere(cutoff, "updatedAt"),
      },
    }),
    getAdminOpportunityVolume({ kind: "period", cutoff }),
    taskCompletion(cutoff),
  ]);
  return {
    applicationFunnel: [
      metric("Submitted", applications.submitted, applications.submitted),
      metric("Reviewed", applications.reviewed, applications.submitted),
      metric("Interview", applications.interview, applications.submitted),
      metric("Accepted", applications.accepted, applications.submitted),
    ],
    opportunityApplicantCounts: opportunityApplicantCounts.map(
      (opportunity) => ({
        label: opportunity.title,
        value: opportunity.applications,
      }),
    ),
    placementFunnel: [
      metric("Requests created", placementRequests, placementRequests),
      metric("Assigned", assignedPlacementRequests, placementRequests),
      metric("Outreach started", outreachStartedRequests, placementRequests),
    ],
    range,
    staffTaskCompletion: completedTasks.map(({ first, value }) => ({
      label: formatDay(first),
      value,
    })),
    studentFunnel: [
      metric("Student users", students, students),
      metric("Completed profiles", profiles.completed, students),
      metric("Completed + resume", profiles.withResume, profiles.completed),
      metric(
        "Completed + application",
        profiles.withSubmission,
        profiles.completed,
      ),
    ],
  };
}
