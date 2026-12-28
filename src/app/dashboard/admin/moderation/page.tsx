import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import {
  ModerationQueue,
  type ModerationOpportunityItem,
} from "@/components/admin/moderation-queue";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";
import {
  getModerationChecks,
  normalizeModerationToken,
} from "@/lib/moderation/moderation-checks";

export default async function AdminModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  await assertAdminAccess();
  const { error } = await searchParams;

  const [partners, opportunities] = await Promise.all([
    prisma.partnerOrganization.findMany({
      where: {
        isSystemPlaceholder: false,
        verificationStatus: {
          not: "VERIFIED",
        },
      },
      orderBy: [
        {
          createdAt: "desc",
        },
      ],
      select: {
        contactEmail: true,
        id: true,
        name: true,
        verificationChecklist: true,
        verificationNotes: true,
        verificationStatus: true,
      },
    }),
    prisma.opportunity.findMany({
      where: {
        organization: { isSystemPlaceholder: false },
        visibility: "PUBLIC_DIRECTORY",
        OR: [
          {
            status: {
              in: ["PENDING_APPROVAL", "REJECTED"],
            },
          },
          {
            moderationFlags: {
              isEmpty: false,
            },
          },
        ],
      },
      orderBy: [
        {
          updatedAt: "desc",
        },
      ],
      select: {
        applicationInstructions: true,
        deadline: true,
        description: true,
        id: true,
        moderationFlags: true,
        moderationNotes: true,
        organization: {
          select: {
            id: true,
            name: true,
            verificationStatus: true,
          },
        },
        status: true,
        title: true,
      },
    }),
  ]);
  const titleCounts = new Map<string, number>();

  for (const opportunity of opportunities) {
    const key = `${opportunity.organization.id}:${normalizeModerationToken(
      opportunity.title,
    )}`;
    titleCounts.set(key, (titleCounts.get(key) ?? 0) + 1);
  }

  const moderationOpportunities: ModerationOpportunityItem[] =
    opportunities.map((opportunity) => {
      const key = `${opportunity.organization.id}:${normalizeModerationToken(
        opportunity.title,
      )}`;

      return {
        ...opportunity,
        checks: getModerationChecks({
          opportunity,
          similarTitleCount: titleCounts.get(key) ?? 0,
        }),
      };
    });
  const flaggedCount = moderationOpportunities.filter(
    (opportunity) => opportunity.moderationFlags.length > 0,
  ).length;
  const pendingCount = moderationOpportunities.filter(
    (opportunity) => opportunity.status === "PENDING_APPROVAL",
  ).length;

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Quality and safety"
        title="Moderation"
        description="Review partner verification state, opportunity quality checks, moderation flags, and safe publish/reject/archive actions."
      />

      {typeof error === "string" && error && (
        <p
          className="workspace-caution rounded-lg border p-4 text-sm"
          role="alert"
        >
          {error}
        </p>
      )}
      <StatGroup>
        <StatCard
          helper="Partners that are not currently verified."
          label="Unverified partners"
          value={partners.length.toString()}
        />
        <StatCard
          helper="Opportunities waiting for moderation."
          label="Pending"
          value={pendingCount.toString()}
        />
        <StatCard
          helper="Opportunities with stored moderation flags."
          label="Flagged"
          value={flaggedCount.toString()}
        />
      </StatGroup>

      <ModerationQueue
        opportunities={moderationOpportunities}
        partners={partners}
        redirectTo="/dashboard/admin/moderation"
      />
    </div>
  );
}
