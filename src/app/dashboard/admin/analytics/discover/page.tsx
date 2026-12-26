import { RecordTable } from "@/components/dashboard/record-table";
import {
  visiblePercent as pct,
  visibleCount,
} from "@/lib/analytics/discover-events";
function sourceHost(raw: string) {
  try {
    return new URL(raw).hostname || "Invalid URL";
  } catch {
    return "Invalid URL";
  }
}
import Link from "next/link";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { submissionsSince } from "@/lib/applications/submission";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
export const dynamic = "force-dynamic";

type Row = {
  label: string;
  visitors: number;
  registered: number;
  activated: number;
  details: number;
  outbound: number;
};
export default async function DiscoverReport() {
  await assertAdminAccess();
  const since = new Date(new Date().getTime() - 29 * 86400000);
  since.setUTCHours(0, 0, 0, 0);
  const scope = studentDirectoryOpportunityWhere();
  const [
    rows,
    retained,
    runs,
    revisions,
    queue,
    sources,
    live,
    registered,
    partners,
    saves,
    submitted,
    external,
    verifiedOutcomes,
    zero,
    impressions,
    clicks,
    emailed,
    failed,
    read,
    stale,
  ] = await Promise.all([
    prisma.$queryRaw<Row[]>`WITH base AS (
   SELECT visitor,channel,variant,referral,
      bool_or(event='registered') registered, bool_or(event='activated') activated,
      bool_or(event='detail') details,bool_or(event='outbound') outbound
   FROM "DiscoverVisit"
   WHERE day BETWEEN (now() AT TIME ZONE 'UTC')::date-29 AND (now() AT TIME ZONE 'UTC')::date
   GROUP BY visitor,channel,variant,referral HAVING bool_or(event='visit')
 )
 SELECT CASE WHEN grouping(channel)=0 THEN 'Channel · '||channel WHEN grouping(variant)=0 THEN 'Group · '||variant WHEN grouping(referral)=0 THEN 'Referral · '||left(referral,10) ELSE 'All' END label,
 count(distinct visitor)::int visitors,count(distinct visitor) filter(where registered)::int registered,
 count(distinct visitor) filter(where registered and activated)::int activated,count(distinct visitor) filter(where details)::int details,count(distinct visitor) filter(where outbound)::int outbound
 from base group by grouping sets ((),(channel),(variant),(referral))
 having count(distinct visitor)>=5 and (grouping(referral)=1 or referral is not null)
 order by visitors desc,label limit 40`,
    prisma.$queryRaw<
      { n: number; eligible: number; returned: number; active: number }[]
    >`with clock as (select (now() at time zone 'UTC')::date today),
 visits as (select day,visitor from "DiscoverVisit", clock where event='visit' and day between today-60 and today),
 cohort as (select visitor,min(day) first_day from "DiscoverVisit",clock where event='entry' and day between today-60 and today group by visitor)
 select d.n,count(c.visitor)::int eligible,count(v.visitor)::int returned,(select count(distinct visitor)::int from visits,clock where day>clock.today-d.n) active
 from (values (1),(7),(30)) d(n) cross join clock left join cohort c on c.first_day+d.n<clock.today left join visits v on v.visitor=c.visitor and v.day=c.first_day+d.n group by d.n order by d.n`,
    prisma.discoverRun.findMany({ orderBy: { started: "desc" }, take: 31 }),
    prisma.discoverRevision.findMany({
      orderBy: { created: "desc" },
      take: 30,
      select: { kind: true, created: true, opportunityId: true },
    }),
    prisma.opportunity.findMany({
      where: {
        visibility: "PUBLIC_DIRECTORY",
        status: "PUBLISHED",
        OR: [
          {
            verificationStatus: {
              in: ["NEEDS_REVIEW", "BROKEN_LINK", "STALE"],
            },
          },
          { nextVerificationAt: { lte: new Date() } },
          { nextVerificationAt: null },
        ],
      },
      orderBy: [{ verificationStatus: "asc" }, { nextVerificationAt: "asc" }],
      select: { id: true, title: true, verificationStatus: true },
      take: 20,
    }),
    prisma.discoverSource.findMany({
      select: { url: true, state: true, successes: true, failures: true },
      orderBy: [{ failures: "desc" }, { checked: "desc" }],
      take: 20,
    }),
    prisma.opportunity.count({ where: scope }),
    prisma.user.count({
      where: { createdAt: { gte: since }, role: "STUDENT" },
    }),
    prisma.user.count({
      where: { createdAt: { gte: since }, role: "PARTNER" },
    }),
    prisma.savedOpportunity.count({
      where: { createdAt: { gte: since }, dismissedAt: null },
    }),
    prisma.application.count({
      where: { ...submissionsSince(since), applicationMethod: "FP_INTERNAL" },
    }),
    prisma.application.count({
      where: {
        ...submissionsSince(since),
        applicationMethod: "EXTERNAL_PORTAL",
      },
    }),
    prisma.application.count({
      where: {
        ...submissionsSince(new Date(0)),
        applicationMethod: "FP_INTERNAL",
        reviewedAt: { gte: since },
        status: { in: ["ACCEPTED", "REJECTED"] },
      },
    }),
    prisma.recommendationEvent.count({
      where: {
        createdAt: { gte: since },
        eventType: "SEARCH_RESULTS",
        resultCount: 0,
      },
    }),
    prisma.recommendationEvent.count({
      where: { createdAt: { gte: since }, eventType: "IMPRESSION" },
    }),
    prisma.recommendationEvent.count({
      where: { createdAt: { gte: since }, eventType: "CLICK" },
    }),
    prisma.auditLog.count({
      where: { action: "STUDENT_EMAIL_SENT", createdAt: { gte: since } },
    }),
    prisma.auditLog.count({
      where: { action: "STUDENT_EMAIL_FAILED", createdAt: { gte: since } },
    }),
    prisma.notification.count({ where: { readAt: { gte: since } } }),
    prisma.opportunity.count({
      where: {
        ...scope,
        AND: [
          { OR: [{ lastVerifiedAt: null }, { lastVerifiedAt: { lt: since } }] },
        ],
      },
    }),
  ]);
  const metrics = {
    "Live listings": live,
    "Student registrations": registered,
    "Partner accounts": partners,
    "New saves still active": saves,
    "FP submissions": submitted,
    "External reports": external,
    "Reviewed FP decisions": verifiedOutcomes,
    "Empty searches": zero,
    "Recommendation clicks": clicks,
    "Recommendation impressions": impressions,
    "Reminder emails accepted": emailed,
    "Failed email attempts": failed,
    "Inbox items read": read,
    "Live listings without a recent check": stale,
  };
  const card = "workspace-panel space-y-4 text-sm leading-6";
  const latest = runs.find((r) => r.id.startsWith("directory-"));
  return (
    <div className="space-y-6 min-w-0">
      <DashboardHeading
        eyebrow="Last 30 days · UTC"
        title="FP Discover"
        description="Track student engagement and check which listings need attention."
      />
      <section className={card}>
        <h2 className="workspace-title">Directory health</h2>
        <p role="status">
          {!latest ||
          latest.started.getTime() < new Date().getTime() - 36 * 3600000
            ? "Daily check overdue"
            : latest.status === "ok"
              ? "Daily check completed"
              : "Daily check needs attention"}{" "}
          ·{" "}
          {latest?.started.toISOString().slice(0, 16).replace("T", " ") ??
            "No report yet"}
        </p>
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-x-4 gap-y-5 lg:grid-cols-4">
          {Object.entries(metrics).map(([k, v]) => (
            <div key={k}>
              <dt className="font-medium text-muted-foreground">{k}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">
                {v.toLocaleString("en")}
              </dd>
            </div>
          ))}
        </dl>
        <p>
          {zero > 0
            ? "Review empty searches before adding more guides. "
            : null}
          {queue.length
            ? "Check outstanding verification requests."
            : "No outstanding verifications in this view."}
        </p>
        <Link
          className="workspace-secondary"
          href="/dashboard/admin/opportunities/verification"
        >
          Review opportunities
        </Link>
      </section>
      <section className={card}>
        <h2 className="workspace-title">Opted-in browsers</h2>
        <p>
          Unique browsers by first measured channel. Detail views cover public
          listings. A host link click does not confirm a visit or submission.
          Activation counts new student registrations observed with a save or
          application workspace, including drafts. Groups below five are hidden
          and small nonzero counts are masked.
        </p>
        {!rows.length && (
          <p>No group has reached five opted-in browsers in this period.</p>
        )}
        {rows.length > 0 && (
          <RecordTable
            label="Acquisition and activation"
            rows={rows.map((r, index) => ({ ...r, id: r.label + index }))}
            columns={[
              { label: "Source", width: "16%", render: (r) => r.label },
              { label: "Visitors", render: (r) => r.visitors },
              {
                label: "Viewed details",
                render: (r) => visibleCount(r.details),
              },
              {
                label: "Clicked application link",
                render: (r) => visibleCount(r.outbound),
              },
              {
                label: "Registered",
                render: (r) => visibleCount(r.registered),
              },
              { label: "Activated", render: (r) => visibleCount(r.activated) },
              {
                label: "Visit to registration",
                render: (r) => pct(r.registered, r.visitors),
              },
              {
                label: "Registration to activation",
                render: (r) => pct(r.activated, r.registered),
              },
            ]}
          />
        )}
        {retained.map((r) => (
          <p key={r.n}>
            {r.n}-day active browsers <strong>{visibleCount(r.active)}</strong>{" "}
            · Day {r.n} return rate {pct(r.returned, r.eligible)} (
            {visibleCount(r.returned)} of {visibleCount(r.eligible)} eligible)
          </p>
        ))}
        <p>
          Returns use completed UTC days since the first observed visit in the
          last 60 days. A and B are stable comparison groups with identical
          experiences. No newsletter subscription or open tracking. Email counts
          reflect provider acceptance and failures. Only observed milestones are
          attributed. Browser resets and delayed sign-in can affect counts.
        </p>
      </section>
      {queue.length > 0 && (
        <section className={card}>
          <h2 className="workspace-title">Verification queue</h2>
          {queue.map((x) => (
            <Link
              key={x.id}
              className="block underline"
              href={
                "/dashboard/admin/opportunities/" +
                encodeURIComponent(x.id) +
                "/edit"
              }
            >
              {x.title} ·{" "}
              {x.verificationStatus === "VERIFIED" ? "Recheck" : "On hold"}
            </Link>
          ))}
        </section>
      )}
      <section className={card}>
        <h2 className="workspace-title">Source checks</h2>
        {!sources.length && (
          <p>
            No automated source checks recorded. Source approval is required
            before fetching.
          </p>
        )}
        {sources.map((x) => (
          <p className="break-words" key={x.url}>
            {sourceHost(x.url)} · {x.state} · {x.successes} successful checks ·{" "}
            {x.failures} consecutive failures
          </p>
        ))}
      </section>
      <section className={card}>
        <h2 className="workspace-title">Run history</h2>
        {!runs.length && <p>No runs recorded yet.</p>}
        {runs.map((r) => (
          <details key={r.id} className="workspace-disclosure">
            <summary className="[overflow-wrap:anywhere]">
              {r.id} · {r.status}
            </summary>
            <pre className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">
              {JSON.stringify(r.summary, null, 2)}
            </pre>
          </details>
        ))}
        <details className="workspace-disclosure">
          <summary>Recent listing changes</summary>
          {!revisions.length && <p>No changes recorded yet.</p>}
          {revisions.map((r) => (
            <p
              className="break-all"
              key={r.opportunityId + r.created.toISOString()}
            >
              {r.created.toISOString().slice(0, 10)} · {r.kind} ·{" "}
              {r.opportunityId}
            </p>
          ))}
        </details>
      </section>
    </div>
  );
}
