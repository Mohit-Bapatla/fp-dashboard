import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import type { FeedbackType } from "@/generated/prisma/enums";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";

type AdminFeedbackPageProps = {
  searchParams: Promise<{
    feedbackType?: string;
  }>;
};

const feedbackTypes: FeedbackType[] = [
  "STUDENT_APPLICATION_EXPERIENCE",
  "STUDENT_PLACEMENT_REQUEST",
  "PARTNER_APPLICANT_QUALITY",
  "PARTNER_REVIEW_USEFULNESS",
  "STAFF_MATCH_QUALITY",
  "STAFF_PLACEMENT_DIFFICULTY",
];

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getFeedbackType(value: string | undefined) {
  return value && feedbackTypes.includes(value as FeedbackType)
    ? (value as FeedbackType)
    : "";
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

export default async function AdminFeedbackPage({
  searchParams,
}: AdminFeedbackPageProps) {
  await assertAdminAccess();

  const params = await searchParams;
  const feedbackType = getFeedbackType(params.feedbackType);
  const where = feedbackType ? { feedbackType } : {};
  const [feedback, totalCount, averageRows] = await Promise.all([
    prisma.feedback.findMany({
      where,
      orderBy: {
        updatedAt: "desc",
      },
      take: 100,
      select: {
        author: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        createdAt: true,
        entityId: true,
        entityType: true,
        feedbackType: true,
        id: true,
        notes: true,
        rating: true,
        updatedAt: true,
      },
    }),
    prisma.feedback.count({ where }),
    prisma.feedback.aggregate({
      where,
      _avg: {
        rating: true,
      },
    }),
  ]);
  const averageRating = averageRows._avg.rating
    ? averageRows._avg.rating.toFixed(1)
    : "0.0";

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Feedback loops"
        title="Feedback Review"
        description="Read feedback on applications, placement requests and reviews."
      />

      <StatGroup>
        <StatCard
          helper="Feedback records matching the current filter."
          label="Submissions"
          value={totalCount.toString()}
        />
        <StatCard
          helper="Average 1-5 rating."
          label="Average rating"
          value={averageRating}
        />
        <StatCard
          helper="Visible rows are limited to the latest 100."
          label="Displayed"
          value={feedback.length.toString()}
        />
      </StatGroup>

      <section className="workspace-panel">
        <form className="flex flex-wrap items-end gap-4">
          <label className="min-w-0 flex-1 basis-64 text-sm font-medium text-foreground">
            Feedback type
            <select
              className="workspace-field mt-2"
              defaultValue={feedbackType}
              name="feedbackType"
            >
              <option value="">Any type</option>
              {feedbackTypes.map((type) => (
                <option key={type} value={type}>
                  {formatEnumLabel(type)}
                </option>
              ))}
            </select>
          </label>
          <button className="workspace-action" type="submit">
            Apply
          </button>
          <Link
            prefetch={false}
            className="workspace-secondary"
            href="/dashboard/admin/feedback"
          >
            Clear
          </Link>
        </form>
      </section>

      <section className="workspace-panel">
        {feedback.length > 0 ? (
          <div className="divide-y divide-border">
            {feedback.map((item) => {
              const authorName =
                [item.author.firstName, item.author.lastName]
                  .filter(Boolean)
                  .join(" ") || item.author.email;

              return (
                <article
                  className="grid gap-3 py-4 lg:grid-cols-[220px_minmax(0,1fr)_120px]"
                  key={item.id}
                >
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {authorName}
                    </p>
                    <p className="mt-1 text-xs font-medium text-muted-foreground">
                      {formatEnumLabel(item.author.role)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {formatEnumLabel(item.feedbackType)}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.entityType} | {item.entityId}
                    </p>
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                      {item.notes || "No notes provided."}
                    </p>
                  </div>
                  <div className="lg:text-right">
                    <p className="text-lg font-semibold text-foreground">
                      {item.rating}/5
                    </p>
                    <p className="mt-1 text-xs font-medium text-muted-foreground">
                      {formatDate(item.updatedAt)}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="text-sm leading-6 text-muted-foreground">
            Feedback will appear after students, partners, or staff submit
            ratings.
          </p>
        )}
      </section>
    </div>
  );
}
