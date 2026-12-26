import type { ReactNode } from "react";
import type { PartnerVerificationStatus } from "@/generated/prisma/enums";
import {
  ArrowRight,
  BarChart3,
  Handshake,
  LifeBuoy,
  Plus,
  Rocket,
} from "lucide-react";
import Link from "next/link";

import { DashboardHeading } from "./dashboard-heading";
import { countRows, QuickLinks, type StatusCounts } from "./overview";
import styles from "./overview.module.css";
import {
  PartnerOpportunityList,
  type PartnerOpportunityListItem,
} from "@/components/partner/partner-opportunity-list";

export function PartnerOverview({
  organizationName,
  verificationStatus,
  opportunities,
  statuses,
  applicationCount,
  notice,
  children,
}: {
  organizationName: string | null;
  verificationStatus?: PartnerVerificationStatus;
  opportunities: PartnerOpportunityListItem[];
  statuses: StatusCounts | null;
  applicationCount: number | null;
  notice?: ReactNode;
  children?: ReactNode;
}) {
  const total = (...states: string[]) =>
    countRows(statuses ?? [], ...states).toLocaleString("en-US");

  const suspended = verificationStatus === "SUSPENDED";
  const empty =
    statuses !== null &&
    countRows(statuses) === 0 &&
    opportunities.length === 0;
  const hasApplications = applicationCount !== null && applicationCount > 0;
  const editable =
    opportunities.find(({ status }) => status === "REJECTED") ??
    opportunities.find(({ status }) => status === "DRAFT");
  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading eyebrow={organizationName} title="Partner Dashboard">
        <Link
          className={suspended ? "workspace-secondary" : "workspace-action"}
          href="/dashboard/partner/opportunities/new"
          prefetch={false}
        >
          <Plus aria-hidden size={17} />{" "}
          {suspended
            ? "New draft"
            : empty
              ? "Create your first draft"
              : verificationStatus === "VERIFIED"
                ? "New opportunity"
                : "New draft"}
        </Link>
      </DashboardHeading>
      {notice}
      <div className={styles.partner}>
        <Link
          className={styles.applicants}
          data-quiet={!hasApplications || suspended || undefined}
          href="/dashboard/partner/applicants"
          prefetch={false}
        >
          <div>
            <strong data-unavailable={applicationCount === null || undefined}>
              {applicationCount === null
                ? "Unavailable"
                : applicationCount.toLocaleString("en-US")}
            </strong>
            <span>Submitted applications across linked organizations</span>
          </div>
          <span>
            {hasApplications && !suspended
              ? "Review applicants"
              : "View applicants"}{" "}
            <ArrowRight size={17} aria-hidden />
          </span>
        </Link>
        <section className={styles.listings}>
          <h2>All linked organizations</h2>
          {statuses ? (
            <div>
              {[
                ["Opportunities", total(), ""],
                ["Published", total("PUBLISHED"), "?status=PUBLISHED"],
                ["Closed", total("CLOSED"), "?status=CLOSED"],
              ].map(([label, value, query]) => (
                <Link
                  key={label}
                  href={`/dashboard/partner/opportunities${query}`}
                  prefetch={false}
                >
                  <strong>{value}</strong>
                  {label}
                </Link>
              ))}
            </div>
          ) : (
            <p className="py-4 text-sm text-muted-foreground">
              Listing totals are unavailable. You can still review recent
              opportunities below.
            </p>
          )}
          {editable && !suspended && (
            <Link
              className={styles.returnToDraft}
              href={`/dashboard/partner/opportunities/${editable.id}/edit`}
              prefetch={false}
            >
              <span>
                {editable.status === "REJECTED"
                  ? "Review rejected listing"
                  : "Continue draft"}
              </span>
              <span>
                {editable.title} <ArrowRight aria-hidden size={17} />
              </span>
            </Link>
          )}
        </section>
      </div>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h2 className="workspace-title">Recent opportunities</h2>
          <Link
            className="workspace-link"
            href="/dashboard/partner/opportunities"
            prefetch={false}
          >
            Manage all listings <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        {suspended && opportunities.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            There are no listings to review. Contact support about restoring
            organization verification.
          </p>
        ) : (
          <PartnerOpportunityList opportunities={opportunities} />
        )}
      </section>
      <QuickLinks
        title="Partner resources"
        items={[
          {
            label: "Analytics",
            href: "/dashboard/partner/analytics",
            icon: BarChart3,
          },
          {
            label: "Partner success",
            href: "/dashboard/partner/success",
            icon: Handshake,
          },
          {
            label: "Beta guide",
            href: "/dashboard/partner/beta",
            icon: Rocket,
          },
          { label: "Support", href: "/dashboard/support", icon: LifeBuoy },
        ]}
      />
      {children}
    </div>
  );
}
