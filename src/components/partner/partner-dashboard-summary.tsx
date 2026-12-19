import { Building2, Globe2, Mail, MapPin, ShieldAlert } from "lucide-react";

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

  return (
    <section className="workspace-panel">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="workspace-title">{organization.name}</h2>
          {organization.description && (
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              {organization.description}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <span
            className={[
              "inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium",
              organization.status === "PARTNERED"
                ? "workspace-positive"
                : organization.status === "REJECTED" ||
                    organization.status === "PAUSED"
                  ? "workspace-neutral"
                  : organization.status === "INTERESTED" ||
                      organization.status === "MEETING_SCHEDULED"
                    ? "workspace-flag"
                    : "border-border bg-muted/50 text-muted-foreground",
            ].join(" ")}
          >
            {formatStatus(organization.status)}
          </span>
          <span
            className={[
              "inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium",
              isVerified ? "workspace-positive" : "workspace-flag",
            ].join(" ")}
          >
            {isVerified ? "Verified" : "Verification pending"}
          </span>
        </div>
      </div>

      {!isVerified ? (
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldAlert aria-hidden="true" className="size-4" />
            Organization not yet verified or approved
          </div>
          <p className="mt-1">
            You can prepare drafts here. Future Physicians must verify your
            organization and approve each listing before students can see it.
          </p>
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryFact
          icon={Building2}
          label="Organization type"
          value={organization.type ?? "Not provided"}
        />
        <SummaryFact
          icon={MapPin}
          label="Location"
          value={organizationLocation(organization)}
        />
        <SummaryFact
          icon={Mail}
          label="Contact email"
          value={organization.contactEmail ?? "Not provided"}
        />
        <SummaryFact
          icon={Globe2}
          label="Linked organizations"
          value={organizationCount.toString()}
        />
      </div>

      <div className="mt-6">
        <p className="text-sm font-medium text-muted-foreground">
          Specialty areas
        </p>
        {organization.specialtyAreas.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {organization.specialtyAreas.map((specialty) => (
              <span
                className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-foreground"
                key={specialty}
              >
                {specialty}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Not provided</p>
        )}
      </div>
    </section>
  );
}

type SummaryFactProps = {
  icon: typeof Building2;
  label: string;
  value: string;
};

function SummaryFact({ icon: Icon, label, value }: SummaryFactProps) {
  return (
    <div className="border-t border-border pt-3">
      <Icon
        aria-hidden="true"
        className="float-left mr-1.5 size-4 text-primary"
      />
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}
