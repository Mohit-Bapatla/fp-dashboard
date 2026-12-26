import Link from "next/link";
import { submittedApplicationScope } from "@/lib/applications/submission";
import {
  StatusBreakdown,
  countRows,
  type StatusCounts,
} from "@/components/dashboard/overview";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import {
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  ClipboardCheck,
  FileClock,
  GraduationCap,
  ListChecks,
} from "lucide-react";

import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";

type RecentApplicationItem = {
  createdAt: Date;
  id: string;
  opportunity: {
    organization: {
      name: string;
    };
    title: string;
  };
  status: string;
  studentProfile: {
    user: {
      email: string;
      firstName: string | null;
      lastName: string | null;
    };
  };
  submittedAt: Date | null;
};

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatDate(value: Date | null) {
  if (!value) {
    return "Not submitted";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

function getStudentName(application: RecentApplicationItem) {
  const { email, firstName, lastName } = application.studentProfile.user;
  const name = [firstName, lastName].filter(Boolean).join(" ");

  return name || email;
}

export default async function AdminAnalyticsPage() {
  await assertAdminAccess();

  const [
    totalStudents,
    completedStudentProfiles,
    totalPartners,
    opportunityStatusCounts,
    applicationStatusCounts,
    placementRequestStatusCounts,
    outreachTaskStatusCounts,
    partnerOpportunityCounts,
    opportunityApplicationCounts,
    recentApplications,
  ] = await Promise.all([
    prisma.user.count({
      where: {
        role: "STUDENT",
      },
    }),
    prisma.studentProfile.count({
      where: {
        school: {
          not: null,
        },
        gradeYear: {
          not: null,
        },
      },
    }),
    prisma.partnerOrganization.count({
      where: { isSystemPlaceholder: false },
    }),
    prisma.opportunity.groupBy({
      by: ["status"],
      where: {
        visibility: "PUBLIC_DIRECTORY",
        organization: { isSystemPlaceholder: false },
      },
      _count: {
        _all: true,
      },
    }),
    prisma.application.groupBy({
      by: ["status"],
      where: {
        ...submittedApplicationScope,
        opportunity: {
          visibility: "PUBLIC_DIRECTORY",
          organization: { isSystemPlaceholder: false },
        },
      },
      _count: {
        _all: true,
      },
    }),
    prisma.placementRequest.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    }),
    prisma.outreachTask.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    }),
    prisma.partnerOrganization.findMany({
      where: { isSystemPlaceholder: false },
      orderBy: {
        name: "asc",
      },
      take: 10,
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            opportunities: true,
          },
        },
      },
    }),
    prisma.opportunity.findMany({
      where: {
        visibility: "PUBLIC_DIRECTORY",
        organization: { isSystemPlaceholder: false },
      },

      select: {
        id: true,
        status: true,
        title: true,
        organization: {
          select: {
            name: true,
          },
        },
        _count: {
          select: {
            applications: { where: submittedApplicationScope },
          },
        },
      },
    }),
    prisma.application.findMany({
      where: {
        ...submittedApplicationScope,
        opportunity: {
          visibility: "PUBLIC_DIRECTORY",
          organization: { isSystemPlaceholder: false },
        },
      },
      orderBy: [
        {
          submittedAt: "desc",
        },
        {
          createdAt: "desc",
        },
      ],
      take: 10,
      select: {
        createdAt: true,
        id: true,
        status: true,
        submittedAt: true,
        opportunity: {
          select: {
            title: true,
            organization: {
              select: {
                name: true,
              },
            },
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
  ]);
  const totalApplications = countRows(applicationStatusCounts);
  const totalOpportunities = countRows(opportunityStatusCounts);
  const staffTasksCompleted = countRows(outreachTaskStatusCounts, "COMPLETED");
  const publishedOpportunities = countRows(
    opportunityStatusCounts,
    "PUBLISHED",
  );
  const draftOpportunities = countRows(opportunityStatusCounts, "DRAFT");
  const pendingOpportunities = countRows(
    opportunityStatusCounts,
    "PENDING_APPROVAL",
  );
  const closedOpportunities = countRows(opportunityStatusCounts, "CLOSED");
  const totalPlacementRequests = countRows(placementRequestStatusCounts);
  const totalOutreachTasks = countRows(outreachTaskStatusCounts);

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Platform activity"
        title="Admin Analytics"
        description="Track operational volume across students, partners, opportunities, applications, placement requests, and outreach tasks."
      />

      <Link
        className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline underline-offset-4"
        href="/dashboard/admin/analytics/discover"
        prefetch={false}
      >
        FP Discover activity and catalog health
        <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
      </Link>
      <StatGroup>
        <StatCard
          helper="Student accounts"
          label="Students"
          value={totalStudents.toString()}
        />
        <StatCard
          helper="Student profiles with core school and grade details."
          label="School and grade on file"
          value={completedStudentProfiles.toString()}
        />
        <StatCard
          helper="Partner organization records."
          label="Partners"
          value={totalPartners.toString()}
        />
        <StatCard
          helper="All opportunities across every partner."
          label="Opportunities"
          value={totalOpportunities.toString()}
        />
        <StatCard
          helper="Directory listings marked published"
          label="Published"
          value={publishedOpportunities.toString()}
        />
        <StatCard
          helper={`${draftOpportunities} draft, ${pendingOpportunities} pending, ${closedOpportunities} closed.`}
          label="Pending approval"
          value={pendingOpportunities.toString()}
        />
        <StatCard
          helper="All submitted or historical application records."
          label="Applications"
          value={totalApplications.toString()}
        />
        <StatCard
          helper="Completed outreach tasks across staff operations."
          label="Tasks completed"
          value={staffTasksCompleted.toString()}
        />
      </StatGroup>

      <section className="grid items-start gap-4 lg:grid-cols-2">
        <BreakdownPanel
          icon={BriefcaseBusiness}
          items={opportunityStatusCounts}
          title="Opportunities by status"
        />
        <BreakdownPanel
          icon={ClipboardCheck}
          items={applicationStatusCounts}
          title="Applications by status"
        />
        <BreakdownPanel
          icon={FileClock}
          items={placementRequestStatusCounts}
          title={`Placement requests by status (${totalPlacementRequests})`}
        />
        <BreakdownPanel
          icon={ListChecks}
          items={outreachTaskStatusCounts}
          title={`Outreach tasks by status (${totalOutreachTasks})`}
        />
      </section>

      <section className="grid items-start gap-4 lg:grid-cols-2">
        <SimpleCountList
          empty="Partner counts will appear after partners are created."
          items={partnerOpportunityCounts.map((partner) => ({
            id: partner.id,
            label: partner.name,
            meta: "opportunities",
            value: partner._count.opportunities,
          }))}
          title="Partner opportunity counts"
        />
        <SimpleCountList
          empty="Application counts will appear after opportunities receive applications."
          items={opportunityApplicationCounts
            .sort(
              (a, b) =>
                b._count.applications - a._count.applications ||
                a.title.localeCompare(b.title),
            )
            .slice(0, 10)
            .map((opportunity) => ({
              id: opportunity.id,
              label: opportunity.title,
              meta: `${opportunity.organization.name} | ${formatEnumLabel(opportunity.status)}`,
              value: opportunity._count.applications,
            }))}
          title="Applications per opportunity"
        />
      </section>

      <section className="workspace-panel">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="workspace-title">Recent application volume</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Latest submitted or created application records.
            </p>
          </div>
          <GraduationCap aria-hidden="true" className="h-5 w-5 text-primary" />
        </div>
        {recentApplications.length > 0 ? (
          <div className="mt-5 divide-y divide-border">
            {recentApplications.map((application) => (
              <div
                className="grid gap-2 py-3 md:grid-cols-[1fr_180px_140px]"
                key={application.id}
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {getStudentName(application)}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {application.opportunity.title} |{" "}
                    {application.opportunity.organization.name}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {formatEnumLabel(application.status)}
                </p>
                <p className="text-sm font-medium text-muted-foreground">
                  {formatDate(application.submittedAt ?? application.createdAt)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-5 text-sm leading-6 text-muted-foreground">
            Recent applications will appear after students apply.
          </p>
        )}
      </section>
    </div>
  );
}

function BreakdownPanel({
  icon: Icon,
  items,
  title,
}: {
  icon: typeof BarChart3;
  items: StatusCounts;
  title: string;
}) {
  return (
    <article className="workspace-panel">
      <div className="flex items-center justify-between gap-4">
        <h2 className="workspace-title">{title}</h2>
        <Icon aria-hidden="true" className="h-5 w-5 text-primary" />
      </div>
      <StatusBreakdown items={items} />
    </article>
  );
}

function SimpleCountList({
  empty,
  items,
  title,
}: {
  empty: string;
  items: Array<{
    id: string;
    label: string;
    meta: string;
    value: number;
  }>;
  title: string;
}) {
  return (
    <article className="workspace-panel">
      <h2 className="workspace-title">{title}</h2>
      {items.length > 0 ? (
        <div className="mt-5 divide-y divide-border">
          {items.map((item) => (
            <div
              className="flex items-center justify-between gap-4 py-3"
              key={item.id}
            >
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {item.label}
                </p>
                <p className="mt-1 text-xs font-medium text-muted-foreground">
                  {item.meta}
                </p>
              </div>
              <p className="text-sm font-semibold text-foreground">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-5 text-sm leading-6 text-muted-foreground">{empty}</p>
      )}
    </article>
  );
}
