import { taskLink } from "@/lib/student/task-link";
import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getRecommendedOpportunities } from "@/lib/matching/recommendations";
import {
  differenceInStudentCalendarDays,
  differenceInZonedCalendarDays,
} from "@/lib/notifications/reminder-schedule";
import {
  categoryPriority,
  weeklyCursorSql,
  type WeeklyRow,
} from "./weekly-plan-query";

export type WeeklyPlanItemCategory =
  | "CONFIRMATION"
  | "DEADLINE"
  | "DUE_SOON"
  | "INTERVIEW"
  | "NEW_OPPORTUNITY"
  | "OPENING"
  | "OVERDUE";

export type WeeklyPlanItem = {
  actionUrl: string;
  category: WeeklyPlanItemCategory;
  date: Date | null;
  detail: string;
  key: string;
  title: string;
};

export type StudentWeeklyPlan = {
  generatedAt: Date;
  items: WeeklyPlanItem[];
  timezone: string;
};

const taskLabels: Record<string, string> = {
  COMPLETE_PARENT_FORM: "Complete the parent form",
  CONFIRM_EXTERNAL_SUBMISSION: "Confirm your external submission",
  CONFIRM_RECOMMENDATION: "Confirm your recommendation",
  OPEN_EXTERNAL_PORTAL: "Open the external application portal",
  PREPARE_ESSAY: "Prepare your essay response",
  PREPARE_FOR_INTERVIEW: "Prepare for your interview",
  REPORT_OUTCOME: "Report your application outcome",
  REQUEST_RECOMMENDATION: "Request your recommendation",
  REVIEW_ELIGIBILITY: "Review your eligibility",
  REVIEW_ESSAY: "Review your essay response",
  REVIEW_OFFICIAL_REQUIREMENTS: "Review the official requirements",
  SCHEDULE_INTERVIEW: "Schedule your interview",
  SELECT_RESUME: "Select a resume",
  SEND_FOLLOW_UP: "Send your follow-up",
  SUBMIT_INTERNAL_APPLICATION: "Submit your FP application",
  UPLOAD_RESUME: "Upload your resume",
  UPLOAD_TRANSCRIPT: "Track your transcript",
};

export function getWeeklyPlanTaskLabel(type: string) {
  return taskLabels[type] ?? "Complete a private application task";
}

export function finalizeWeeklyPlanItems(items: WeeklyPlanItem[], limit = 12) {
  const uniqueItems = Array.from(
    new Map(items.map((item) => [item.key, item])).values(),
  );

  return uniqueItems
    .sort((first, second) => {
      const priorityDifference =
        categoryPriority[first.category] - categoryPriority[second.category];
      if (priorityDifference !== 0) return priorityDifference;

      const firstDate = first.date?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const secondDate = second.date?.getTime() ?? Number.MAX_SAFE_INTEGER;
      if (firstDate !== secondDate) return firstDate - secondDate;

      return first.title.localeCompare(second.title);
    })
    .slice(0, limit);
}

const itemLimit = 12;
const readLimit = 32;
const calendarLabel = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function renderWeeklyRow(
  row: WeeklyRow,
  now: Date,
  timezone: string,
  clock: Intl.DateTimeFormat,
): WeeklyPlanItem | null {
  const path = `/dashboard/student/applications/${row.application}`;
  const taskPath = taskLink(path, row.source);
  const { title, organization, source } = row;
  if (row.kind === "confirmation") {
    return {
      actionUrl: taskPath,
      category: "CONFIRMATION",
      date: null,
      detail: "Confirm only after you submit through the host portal.",
      key: `confirmation:${source}`,
      title: `Confirm your submission for ${title}`,
    };
  }
  const { date } = row;
  // Calendar-only dates are represented by UTC midnight. Meetings always
  // represent an instant, including those scheduled at midnight UTC.
  const timed = row.kind === "interview" || date.getTime() % 86400000 !== 0;
  const days = timed
    ? differenceInZonedCalendarDays(date, now, timezone)
    : differenceInStudentCalendarDays(date, now, timezone);
  if (days > 7 || (days < 0 && row.kind !== "task")) return null;
  if (timed && date < now && (row.kind === "deadline" || row.kind === "target"))
    return null;
  const key = `${source}:${date.toISOString()}`;
  if (row.kind === "interview")
    return {
      actionUrl: path,
      category: "INTERVIEW",
      date,
      detail: clock.format(date),
      key: `interview:${key}`,
      title: `Prepare for your ${title} interview`,
    };
  const label = timed
    ? `${clock.format(date)} (${timezone})`
    : calendarLabel.format(date);
  const when =
    days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
  const detail = `Due ${when}, ${label}.`;
  if (row.kind === "deadline")
    return {
      actionUrl: path,
      category: "DEADLINE",
      date,
      detail: `${organization} · ${detail}`,
      key: `application-deadline:${key}`,
      title: `${title} closes this week`,
    };
  if (row.kind === "target")
    return {
      actionUrl: path,
      category: "DUE_SOON",
      date,
      detail,
      key: `target-deadline:${key}`,
      title: `Reach your target for ${title}`,
    };
  if (row.kind === "opening")
    return {
      actionUrl: `/dashboard/student/opportunities/${source}`,
      category: "OPENING",
      date,
      detail: `${organization} · Opens ${label}.`,
      key: `opening:${key}`,
      title: `${title} opens this week`,
    };
  const overdue = days < 0;
  return {
    actionUrl: taskPath,
    category: overdue ? "OVERDUE" : "DUE_SOON",
    date,
    detail: overdue ? `${-days} day${days === -1 ? "" : "s"} overdue.` : detail,
    key: `task-${overdue ? "overdue" : "due"}:${key}`,
    title: `${getWeeklyPlanTaskLabel(row.taskType ?? "CUSTOM")} for ${title}`,
  };
}

export type WeeklyInput = {
  now: Date;
  studentProfileId: string;
  timezone: string;
};

// The database owns a transaction-local cursor. Fetching a bounded batch
// allows JS localeCompare to break every title tie at the 12th position,
// even on installations with a different database collation. No connection
// stays open during the recommendations read or a notification delivery.
export async function readWeeklyPlanItems(
  tx: Pick<Prisma.TransactionClient, "$queryRaw" | "$executeRaw">,
  { now, studentProfileId, timezone }: WeeklyInput,
) {
  const clock = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  });
  await tx.$executeRaw(weeklyCursorSql(studentProfileId, now, timezone));
  let top: WeeklyPlanItem[] = [];
  try {
    for (;;) {
      const rows = await tx.$queryRaw<
        WeeklyRow[]
      >`FETCH FORWARD 32 FROM weekly_plan`;
      const additions: WeeklyPlanItem[] = [];
      for (const row of rows) {
        const item = renderWeeklyRow(row, now, timezone, clock);
        if (item) additions.push(item);
      }
      top = finalizeWeeklyPlanItems([...top, ...additions], itemLimit);
      if (rows.length < readLimit) break;
      const last = rows[rows.length - 1];
      const cutoff = top[itemLimit - 1];
      if (
        cutoff &&
        (last.priority > categoryPriority[cutoff.category] ||
          (last.priority === categoryPriority[cutoff.category] &&
            (last.date?.getTime() ?? Infinity) >
              (cutoff.date?.getTime() ?? Infinity)))
      )
        break;
    }
    return top;
  } finally {
    await tx.$executeRaw`CLOSE weekly_plan`;
  }
}

export async function getStudentWeeklyPlan({
  now = new Date(),
  studentProfileId,
  timezone,
}: Omit<WeeklyInput, "now"> & { now?: Date }): Promise<StudentWeeklyPlan> {
  const result: StudentWeeklyPlan = { generatedAt: now, items: [], timezone };
  if (!studentProfileId.trim()) return result;
  const profile = await prisma.studentProfile.findUnique({
    where: { id: studentProfileId },
    select: { id: true },
  });
  if (!profile) return result;
  const items = await prisma.$transaction((tx) =>
    readWeeklyPlanItems(tx, { now, studentProfileId, timezone }),
  );
  if (items.length < itemLimit) {
    const discoveries = await getRecommendedOpportunities(studentProfileId, {
      now,
      section: "new",
    });
    for (const { opportunity, eligibility } of discoveries.slice(0, 3)) {
      items.push({
        actionUrl: `/dashboard/student/opportunities/${opportunity.id}`,
        category: "NEW_OPPORTUNITY",
        date: opportunity.deadline,
        detail: `${opportunity.organization.name} · ${eligibility.category === "STRONG_MATCH" ? "Strong match" : "Possible match"}.`,
        key: `new-opportunity:${opportunity.id}`,
        title: `New opportunity: ${opportunity.title}`,
      });
    }
  }
  return { ...result, items: finalizeWeeklyPlanItems(items) };
}
