import type { ReactNode } from "react";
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
  opportunities,
  statuses,
  applicationCount,
  notice,
  children,
}: {
  organizationName: string | null;
  opportunities: PartnerOpportunityListItem[];
  statuses: StatusCounts | null;
  applicationCount: number | null;
  notice?: ReactNode;
  children?: ReactNode;
}) {
  const total = (...states: string[]) =>
    countRows(statuses ?? [], ...states).toLocaleString("en-US");

  const editable =
    opportunities.find(({ status }) => status === "REJECTED") ??
    opportunities.find(({ status }) => status === "DRAFT");
  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading eyebrow={organizationName} title="Partner Dashboard">
        <Link
          className="workspace-action"
          href="/dashboard/partner/opportunities/new"
          prefetch={false}
        >
          <Plus aria-hidden size={17} /> New opportunity
        </Link>
      </DashboardHeading>
      {notice}
      <div className={styles.partner}>
        <Link
          className={styles.applicants}
          href="/dashboard/partner/applicants"
          prefetch={false}
        >
          <div>
            <strong data-unavailable={applicationCount === null || undefined}>
              {applicationCount === null
                ? "Unavailable"
                : applicationCount.toLocaleString("en-US")}
            </strong>
            <span>Applications across all listings</span>
          </div>
          <span>
            Review applicants <ArrowRight size={17} aria-hidden />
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
          {editable && (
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
        <PartnerOpportunityList opportunities={opportunities} />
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
