import { ArrowRight } from "lucide-react";
import Link from "next/link";

import type {
  PartnerStatus,
  PartnerVerificationStatus,
} from "@/generated/prisma/enums";

type PartnerOrganizationSummary = {
  name: string;
  status: PartnerStatus;
  verificationStatus: PartnerVerificationStatus;
  website: string | null;
  type: string | null;
  description: string | null;
  location: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  specialtyAreas: string[];
  contactEmail: string | null;
};

type PartnerDashboardSummaryProps = {
  organization: PartnerOrganizationSummary;
  organizationCount: number;
};

function formatStatus(status: PartnerStatus) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function organizationLocation(organization: PartnerOrganizationSummary) {
  return (
    organization.location ||
    [organization.city, organization.state, organization.country]
      .filter(Boolean)
      .join(", ") ||
    "Location not provided"
  );
}

export function PartnerDashboardSummary({
  organization,
  organizationCount,
}: PartnerDashboardSummaryProps) {
  const isVerified = organization.verificationStatus === "VERIFIED";

  const suspended = organization.verificationStatus === "SUSPENDED";
  const notices = {
    UNVERIFIED: "Organization verification required",
    IN_REVIEW: "Organization verification in review",
    SUSPENDED: "Organization verification suspended",
    VERIFIED: "Verified organization",
  };

  return (
    <section
      className={
        isVerified
          ? "border-t border-border pt-4"
          : "rounded-xl bg-[var(--brand-apricot)] px-5 py-3"
      }
    >
      <div className="flex items-center justify-between flex-wrap gap-x-6">
        <div>
          <h2 className="workspace-title">
            {notices[organization.verificationStatus]}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6">
            <strong>{organization.name}</strong>
            {!isVerified &&
              (suspended
                ? " · Contact support before resuming publication. Existing records remain available for review."
                : " · You can prepare drafts. Students can see a listing only after Future Physicians verifies the organization and approves the listing.")}
          </p>
          {organizationCount > 1 && (
            <p className="mt-1 max-w-2xl text-sm leading-6">
              This verification applies to {organization.name} only. Totals and
              recent listings cover all {organizationCount} linked
              organizations.
            </p>
          )}
        </div>
        <Link
          className={suspended ? "workspace-action" : "workspace-link"}
          prefetch={false}
          href={
            suspended ? "/dashboard/support" : "/dashboard/partner/organization"
          }
        >
          {suspended ? "Contact support" : "View organization"}{" "}
          <ArrowRight aria-hidden size={16} />
        </Link>
      </div>
      <details className="workspace-disclosure mt-1">
        <summary className="w-fit">Organization details</summary>
        {organization.description && (
          <p className="mb-4 max-w-3xl text-sm leading-6">
            {organization.description}
          </p>
        )}
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Partner status", formatStatus(organization.status)],
            ["Organization type", organization.type],
            ["Location", organizationLocation(organization)],
            ["Contact email", organization.contactEmail],
            ["Linked organizations", String(organizationCount)],
            ["Specialty areas", organization.specialtyAreas.join(", ")],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="mt-1 font-semibold">{value || "Not provided"}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}
