import { SubmitAction } from "@/components/dashboard/submit-action";
import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  History,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { statusLabel } from "@/components/dashboard/overview";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import type { Prisma } from "@/generated/prisma/client";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";
import { isSafeExternalUrl } from "@/lib/security/safe-url";
import {
  resolveCorrectionReport,
  resolveExternalOpportunityVerification,
  setOpportunityVerification,
} from "./actions";
import {
  verificationPageHref,
  verificationPages,
  verificationQueues,
  type VerificationPages,
  type VerificationQueue,
  type VerificationSearch,
} from "./pagination";

const sections = {
  listings: {
    label: "Listings to check",
    heading: "Listings needing attention",
    empty: "No public listings need a source or deadline check right now.",
  },
  sources: {
    label: "Pending sources",
    heading: "Student-added sources",
    empty: "No student-added sources are waiting for review.",
  },
  reports: {
    label: "Open corrections",
    heading: "Student correction reports",
    empty: "There are no open correction reports for public listings.",
  },
  runs: {
    label: "Automated checks",
    heading: "Automated freshness reports",
    empty:
      "No automated checks have run yet. Source check results will appear here.",
  },
};

const verificationActions = {
  VERIFIED: "Mark verified",
  NEEDS_REVIEW: "Needs review",
  STALE: "Mark stale",
  BROKEN_LINK: "Broken link",
  ARCHIVED: "Archive",
};

function QueueSection({
  section,
  pages,
  description,
  children,
}: {
  section: VerificationQueue;
  pages: VerificationPages;
  description?: string;
  children: ReactNode;
}) {
  const { heading, empty } = sections[section];
  const { page, total, totalPages, range } = pages[section];
  const Icon = section === "runs" ? History : CheckCircle2;

  return (
    <section
      id={section}
      tabIndex={-1}
      aria-labelledby={`${section}-heading`}
      className="workspace-panel scroll-mt-4"
    >
      <h2 id={`${section}-heading`} className="workspace-title">
        {heading}
      </h2>
      {description && (
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      )}
      {total === 0 ? (
        <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-muted-foreground">
          <Icon aria-hidden className="mt-1 size-4 shrink-0 text-primary" />
          {empty}
        </p>
      ) : (
        <div className="mt-4 divide-y divide-border border-t border-border [&>article]:py-4">
          {children}
        </div>
      )}
      {totalPages > 1 && (
        <nav
          aria-label={`${heading} pages`}
          className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm"
        >
          <span className="text-muted-foreground">
            {range.skip + 1}–{Math.min(range.skip + range.take, total)} of{" "}
            {total.toLocaleString("en-US")}
          </span>
          <div className="flex flex-wrap gap-2">
            {page > 1 && (
              <Link
                className="workspace-secondary"
                href={verificationPageHref(pages, section, page - 1)}
                prefetch={false}
              >
                <ChevronLeft aria-hidden size={16} />
                Previous
                <span className="sr-only">
                  {" "}
                  page of {heading.toLowerCase()}
                </span>
              </Link>
            )}
            {page < totalPages && (
              <Link
                className="workspace-secondary"
                href={verificationPageHref(pages, section, page + 1)}
                prefetch={false}
              >
                Next
                <span className="sr-only">
                  {" "}
                  page of {heading.toLowerCase()}
                </span>
                <ChevronRight aria-hidden size={16} />
              </Link>
            )}
          </div>
        </nav>
      )}
    </section>
  );
}

function sourceSubject({
  title,
  officialSourceUrl,
}: {
  title: string;
  officialSourceUrl: string | null;
}) {
  const host =
    officialSourceUrl && isSafeExternalUrl(officialSourceUrl)
      ? new URL(officialSourceUrl).hostname
      : "No usable source link";
  return `${title} · ${host}`;
}

function SourceLink({ url, label }: { url: string | null; label: string }) {
  if (!url || !isSafeExternalUrl(url)) {
    return (
      <span className="text-sm text-warning">
        {url ? "Source link unavailable" : "No source provided"}
      </span>
    );
  }
  return (
    <a
      className="workspace-secondary"
      href={url}
      rel="noopener noreferrer"
      target="_blank"
    >
      <span className="min-w-0 text-left">
        {label}
        <span className="block font-normal text-xs leading-5 [overflow-wrap:anywhere]">
          {new URL(url).hostname}
        </span>
      </span>
      <span className="sr-only"> (opens in a new tab)</span>
      <ArrowUpRight aria-hidden size={16} />
    </a>
  );
}

function editHref(id: string) {
  return `/dashboard/admin/opportunities/${encodeURIComponent(id)}/edit`;
}

function getFlaggedMaintenanceChecks(metadata: unknown) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return [];
  }
  const checks = (metadata as { checks?: unknown }).checks;
  if (!Array.isArray(checks)) return [];

  return checks.flatMap((check) => {
    if (!check || typeof check !== "object" || Array.isArray(check)) return [];
    const { opportunityId, status } = check as {
      opportunityId?: unknown;
      status?: unknown;
    };
    return typeof opportunityId === "string" &&
      opportunityId.trim().length > 0 &&
      ![".", ".."].includes(opportunityId) &&
      typeof status === "string" &&
      !["HEALTHY", "REDIRECTED"].includes(status)
      ? [{ opportunityId, status }]
      : [];
  });
}

const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const timestamp = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export default async function VerificationQueuePage({
  searchParams,
}: {
  searchParams: Promise<VerificationSearch>;
}) {
  await assertAdminAccess();

  const params = await searchParams;
  const now = new Date();
  const soon = new Date(now);
  soon.setDate(now.getDate() + 14);

  // Use the same visibility and review predicates for totals and records.
  const listingsWhere: Prisma.OpportunityWhereInput = {
    visibility: "PUBLIC_DIRECTORY",
    OR: [
      {
        verificationStatus: {
          in: ["NEEDS_REVIEW", "STALE", "BROKEN_LINK", "ARCHIVED"],
        },
      },
      { officialSourceUrl: null },
      { nextVerificationAt: { lte: soon } },
      {
        deadline: { lt: now },
        availabilityStatus: { in: ["OPEN", "ROLLING"] },
      },
    ],
  };
  const sourcesWhere: Prisma.ExternalOpportunityVerificationRequestWhereInput =
    {
      status: "PENDING",
      opportunity: { visibility: "STUDENT_PRIVATE" },
    };
  const reportsWhere: Prisma.OpportunityCorrectionReportWhereInput = {
    status: "OPEN",
    opportunity: { visibility: "PUBLIC_DIRECTORY" },
  };
  const runsWhere = { action: "OPPORTUNITY_MAINTENANCE_RUN" };

  const [listings, sources, corrections, runs] = await Promise.all([
    prisma.opportunity.count({ where: listingsWhere }),
    prisma.externalOpportunityVerificationRequest.count({
      where: sourcesWhere,
    }),
    prisma.opportunityCorrectionReport.count({ where: reportsWhere }),
    prisma.auditLog.count({ where: runsWhere }),
  ]);
  const pages = verificationPages(params, {
    listings,
    sources,
    reports: corrections,
    runs,
  });
  const [opportunities, externalRequests, reports, maintenanceRuns] =
    await Promise.all([
      listings
        ? prisma.opportunity.findMany({
            where: listingsWhere,
            orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
            ...pages.listings.range,
            select: {
              id: true,
              title: true,
              verificationStatus: true,
              officialSourceUrl: true,
              deadline: true,
              availabilityStatus: true,
              nextVerificationAt: true,
              organization: { select: { name: true } },
              _count: {
                select: { correctionReports: { where: { status: "OPEN" } } },
              },
            },
          })
        : [],
      sources
        ? prisma.externalOpportunityVerificationRequest.findMany({
            where: sourcesWhere,
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            ...pages.sources.range,
            select: {
              createdAt: true,
              id: true,
              opportunity: {
                select: {
                  officialSourceUrl: true,
                  studentOrganizationName: true,
                  title: true,
                },
              },
            },
          })
        : [],
      corrections
        ? prisma.opportunityCorrectionReport.findMany({
            where: reportsWhere,
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            ...pages.reports.range,
            select: {
              id: true,
              category: true,
              details: true,
              opportunity: { select: { id: true, title: true } },
            },
          })
        : [],
      runs
        ? prisma.auditLog.findMany({
            where: runsWhere,
            orderBy: [{ createdAt: "desc" }, { id: "asc" }],
            ...pages.runs.range,
            select: { createdAt: true, id: true, metadata: true },
          })
        : [],
    ]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Opportunity trust"
        title="Verification queue"
        description="Check official sources, review student submissions and correct public listings."
      />
      <StatGroup label="Jump to a queue">
        {verificationQueues.map((key) => (
          <StatCard
            key={key}
            href={`#${key}`}
            label={sections[key].label}
            value={pages[key].total.toLocaleString("en-US")}
          />
        ))}
      </StatGroup>

      <QueueSection section="listings" pages={pages}>
        {opportunities.map((item) => (
          <article key={item.id}>
            <h3 className="font-semibold">{item.title}</h3>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {item.organization.name} · {statusLabel(item.verificationStatus)}{" "}
              · {item._count.correctionReports} open{" "}
              {item._count.correctionReports === 1 ? "report" : "reports"}
            </p>
            {item.deadline &&
              item.deadline < now &&
              ["OPEN", "ROLLING"].includes(item.availabilityStatus) && (
                <p className="mt-1 text-sm text-warning">
                  Deadline passed on {formatOfficialDeadline(item.deadline)}.
                </p>
              )}
            {item.nextVerificationAt && item.nextVerificationAt <= soon && (
              <p className="mt-1 text-sm text-muted-foreground">
                Source check due {date.format(item.nextVerificationAt)}.
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link
                className="workspace-secondary"
                href={editHref(item.id)}
                prefetch={false}
              >
                Review listing<span className="sr-only"> for {item.title}</span>
              </Link>
              <SourceLink
                url={item.officialSourceUrl}
                label="Open official source"
              />
            </div>
            <details className="workspace-disclosure mt-2">
              <summary>
                Update verification
                <span className="sr-only"> for {item.title}</span>
              </summary>
              <div className="flex flex-wrap gap-2">
                {Object.entries(verificationActions).map(([status, label]) => (
                  <form action={setOpportunityVerification} key={status}>
                    <input name="opportunityId" type="hidden" value={item.id} />
                    <input
                      name="verificationStatus"
                      type="hidden"
                      value={status}
                    />
                    <SubmitAction
                      className="workspace-secondary"
                      pendingLabel="Updating…"
                      review={{
                        heading: "Update verification?",
                        subject: sourceSubject(item),
                        confirm: label,
                        destructive: status === "ARCHIVED",
                      }}
                    >
                      {label}
                      <span className="sr-only"> for {item.title}</span>
                    </SubmitAction>
                  </form>
                ))}
              </div>
            </details>
          </article>
        ))}
      </QueueSection>

      <QueueSection
        section="sources"
        pages={pages}
        description="Decide whether a source is suitable for catalog review. The student’s original record stays private."
      >
        {externalRequests.map((request, index) => (
          <article key={request.id}>
            <h3 className="font-semibold">{request.opportunity.title}</h3>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {request.opportunity.studentOrganizationName && (
                <>{request.opportunity.studentOrganizationName} · </>
              )}
              Submitted {date.format(request.createdAt)}
            </p>
            <div className="mt-3">
              <SourceLink
                url={request.opportunity.officialSourceUrl}
                label="Open submitted source"
              />
            </div>
            <form
              action={resolveExternalOpportunityVerification}
              aria-label={`Review source ${index + 1} for ${sourceSubject(request.opportunity)}`}
              className="workspace-filters mt-4"
            >
              <input name="requestId" type="hidden" value={request.id} />
              <label className="text-sm font-medium">
                Review notes (optional)
                <input
                  className="workspace-field mt-2"
                  maxLength={1000}
                  name="resolutionNotes"
                  placeholder="Leave out personal details"
                />
              </label>
              <div>
                <SubmitAction
                  className="workspace-action"
                  name="resolution"
                  value="APPROVED"
                  pendingLabel="Saving…"
                  review={{
                    heading: "Approve this source for catalog intake?",
                    subject: sourceSubject(request.opportunity),
                    explanation:
                      "This marks the source for catalog review. The student’s private listing stays private. Publication is a separate decision.",
                    confirm: "Approve for catalog intake",
                    destructive: false,
                  }}
                >
                  Approve for catalog intake
                </SubmitAction>
                <SubmitAction
                  className="workspace-secondary"
                  name="resolution"
                  value="REJECTED"
                  pendingLabel="Saving…"
                  review={{
                    heading: "Reject this source?",
                    subject: sourceSubject(request.opportunity),
                    explanation:
                      "This closes the request without sending the source for catalog intake. The student’s private listing stays private.",
                    confirm: "Reject source",
                    destructive: true,
                  }}
                >
                  Reject source
                </SubmitAction>
              </div>
            </form>
          </article>
        ))}
      </QueueSection>

      <QueueSection section="reports" pages={pages}>
        {reports.map((report, index) => (
          <article key={report.id}>
            <h3 className="font-semibold">{report.opportunity.title}</h3>
            <p className="mt-1 text-sm font-semibold text-muted-foreground">
              {statusLabel(report.category)}
            </p>
            <p className="mt-2 whitespace-pre-line text-sm leading-6">
              {report.details || "No details supplied."}
            </p>
            <Link
              className="workspace-secondary mt-3"
              href={editHref(report.opportunity.id)}
              prefetch={false}
            >
              Review listing
              <span className="sr-only"> for {report.opportunity.title}</span>
            </Link>
            <form
              action={resolveCorrectionReport}
              aria-label={`Review correction ${index + 1} for ${report.opportunity.title}`}
              className="workspace-filters mt-4"
            >
              <input name="reportId" type="hidden" value={report.id} />
              <label className="text-sm font-medium">
                Resolution notes (optional)
                <input
                  className="workspace-field mt-2"
                  name="resolutionNotes"
                />
              </label>
              <div>
                <SubmitAction
                  className="workspace-action"
                  name="resolution"
                  value="RESOLVED"
                  pendingLabel="Saving…"
                  review={{
                    heading: "Mark this correction as resolved?",
                    subject: report.opportunity.title,
                    explanation:
                      "This closes the report. Any edits to the listing must be saved separately.",
                    confirm: "Resolve",
                    destructive: false,
                  }}
                >
                  Resolve
                </SubmitAction>
                <SubmitAction
                  className="workspace-secondary"
                  name="resolution"
                  value="REJECTED"
                  pendingLabel="Saving…"
                  review={{
                    heading: "Reject this correction?",
                    subject: report.opportunity.title,
                    explanation:
                      "This closes the report and leaves the listing unchanged.",
                    confirm: "Reject",
                    destructive: true,
                  }}
                >
                  Reject
                </SubmitAction>
              </div>
            </form>
          </article>
        ))}
      </QueueSection>

      <QueueSection
        section="runs"
        pages={pages}
        description="Automated checks flag links for review. They never publish, archive or edit a listing."
      >
        {maintenanceRuns.map((run) => {
          const metadata =
            run.metadata &&
            typeof run.metadata === "object" &&
            !Array.isArray(run.metadata)
              ? run.metadata
              : null;
          const checked =
            metadata && typeof metadata.checked === "number"
              ? metadata.checked
              : "Unknown";
          const flaggedChecks = getFlaggedMaintenanceChecks(run.metadata);
          return (
            <article key={run.id}>
              <h3 className="font-semibold">
                {timestamp.format(run.createdAt)} UTC
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {checked} listings checked. Source URLs and response bodies are
                not stored in this run log.
              </p>
              {flaggedChecks.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {flaggedChecks.map((check) => (
                    <li key={`${check.opportunityId}-${check.status}`}>
                      <Link
                        className="workspace-secondary"
                        href={editHref(check.opportunityId)}
                        prefetch={false}
                      >
                        Review {statusLabel(check.status).toLowerCase()} listing
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </QueueSection>
    </div>
  );
}
