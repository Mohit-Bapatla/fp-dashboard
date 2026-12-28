import { redirect } from "next/navigation";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { getPartnerMembershipPage } from "@/lib/partner/membership";
import { getPageParam, getTotalPages, buildPageHref } from "@/lib/pagination";
import { statusLabel } from "@/components/dashboard/overview";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { Building2 } from "lucide-react";

import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { getCurrentPartnerOverview } from "@/lib/partner/context";

export default async function PartnerOrganizationPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { user, organizationCount, primaryOrganization } =
    await getCurrentPartnerOverview();
  const page = getPageParam((await searchParams).page);
  const total = Math.max(0, organizationCount - 1);
  const totalPages = getTotalPages(total);
  const pathname = "/dashboard/partner/organization";
  if (page > totalPages)
    redirect(buildPageHref({ page: totalPages, pathname, searchParams: {} }));
  const others =
    primaryOrganization && total
      ? (
          await getPartnerMembershipPage(user.id, {
            page,
            excludeId: primaryOrganization.id,
          })
        ).items
      : [];
  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Organization profile"
        title="Organization"
        description="Review the partner organization records linked to your account."
      />

      {!primaryOrganization ? (
        <EmptyState
          description="Ask Future Physicians to connect your account. Your organization profile will appear here once it’s linked."
          icon={Building2}
          title="Organization not connected"
          action={{ label: "Contact support", href: "/dashboard/support" }}
        />
      ) : (
        <>
          <StatGroup>
            <StatCard
              helper="Organizations linked to your account."
              label="Linked organizations"
              value={organizationCount.toString()}
            />
            <StatCard
              helper="Current verification state."
              label="Verification"
              value={statusLabel(primaryOrganization.verificationStatus)}
            />
            <StatCard
              helper="Operational partner status."
              label="Partner status"
              value={statusLabel(primaryOrganization.status)}
            />
          </StatGroup>

          <section className="workspace-panel">
            <h2 className="workspace-title">{primaryOrganization.name}</h2>
            <dl className="mt-6 grid gap-4 md:grid-cols-2">
              <OrganizationDetail
                label="Type"
                value={primaryOrganization.type}
              />
              <OrganizationDetail
                label="Contact email"
                value={primaryOrganization.contactEmail}
              />
              <OrganizationDetail
                label="Website"
                value={primaryOrganization.website}
              />
              <OrganizationDetail
                label="Location"
                value={
                  primaryOrganization.location ||
                  [
                    primaryOrganization.city,
                    primaryOrganization.state,
                    primaryOrganization.country,
                  ]
                    .filter(Boolean)
                    .join(", ")
                }
              />
            </dl>
            <div className="mt-6 rounded-lg border border-border bg-muted/35 p-4">
              <p className="text-sm font-medium text-foreground">Description</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {primaryOrganization.description || "Not provided."}
              </p>
            </div>
          </section>
          {total > 0 && (
            <section className="workspace-panel">
              <h2 className="workspace-title">Other linked organizations</h2>
              <ul className="mt-3 divide-y divide-border">
                {others.map((organization) => (
                  <li
                    key={organization.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  >
                    <strong>{organization.name}</strong>
                    <span className="workspace-badge workspace-info">
                      {statusLabel(organization.verificationStatus)}
                    </span>
                  </li>
                ))}
              </ul>
              <PaginationControls
                pathname={pathname}
                page={page}
                searchParams={{}}
                totalPages={totalPages}
                totalCount={total}
              />
            </section>
          )}
        </>
      )}
    </div>
  );
}

function OrganizationDetail({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/35 p-4">
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-2 text-sm font-semibold text-foreground">
        {value || "Not provided"}
      </dd>
    </div>
  );
}
