"use server";

import { retainKnownTime } from "@/lib/opportunities/calendar-input";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  listingErrorPath,
  listingResultPath,
} from "@/app/dashboard/listing-feedback";
import { safeInternalPath } from "@/lib/security/safe-url";

import {
  createAuditLog,
  getActorIdFromClerkUserId,
} from "@/lib/audit/audit-log";
import { assertAdminAccess } from "@/lib/admin/authorization";
import type {
  OpportunityActionState,
  PartnerOrganizationActionState,
} from "@/lib/admin/opportunity-validation";
import {
  emptyPartnerOrganizationActionState,
  validateOpportunityForm,
  validateOpportunityOrganizationReadiness,
  validateOpportunityPublishReadiness,
  validatePartnerOrganizationForm,
} from "@/lib/admin/opportunity-validation";
import { prisma } from "@/lib/db/prisma";
import { createNotifications } from "@/lib/notifications/notifications";
import {
  enforceRateLimit,
  formatRateLimitMessage,
} from "@/lib/security/rate-limit";
import { isStudentExternalOrganizationName } from "@/lib/student/external-opportunity";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function revalidateAdminOpportunityPaths() {
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/opportunities");
  revalidatePath("/dashboard/notifications");
}

export async function saveOpportunity(
  _previousState: OpportunityActionState,
  formData: FormData,
): Promise<OpportunityActionState> {
  const { userId } = await assertAdminAccess();
  const actorId = await getActorIdFromClerkUserId(userId);
  const rateLimit = await enforceRateLimit({
    action: "admin_mutation",
    identifier: `user:${userId}`,
    limit: 100,
    windowSeconds: 60 * 60,
  });

  const validation = validateOpportunityForm(formData);

  if (!validation.success) {
    return {
      fieldErrors: validation.errors,
      formError: "Please fix the highlighted fields.",
      values: validation.values,
    };
  }

  if (!rateLimit.allowed) {
    return {
      fieldErrors: {},
      formError: formatRateLimitMessage(rateLimit),
      values: validation.values,
    };
  }

  const organization = await prisma.partnerOrganization.findFirst({
    where: {
      id: validation.data.organizationId,
      isSystemPlaceholder: false,
    },
    select: {
      id: true,
      verificationStatus: true,
    },
  });

  if (!organization) {
    return {
      fieldErrors: {
        organizationId: "Choose an existing partner organization.",
      },
      formError: "The selected partner organization could not be found.",
      values: validation.values,
    };
  }

  const organizationReadiness = validateOpportunityOrganizationReadiness({
    organizationVerificationStatus: organization.verificationStatus,
    status: validation.data.status,
    verificationStatus: validation.data.verificationStatus,
  });

  if (!organizationReadiness.ready) {
    const message = organizationReadiness.errors.join(" ");

    return {
      fieldErrors: {
        organizationId: message,
        status: message,
      },
      formError: message,
      values: validation.values,
    };
  }

  const opportunityId = validation.values.opportunityId;
  const publishedAt =
    validation.data.status === "PUBLISHED" ? new Date() : undefined;

  if (opportunityId) {
    const existingOpportunity = await prisma.opportunity.findFirst({
      where: {
        id: opportunityId,
        organization: { isSystemPlaceholder: false },
        visibility: "PUBLIC_DIRECTORY",
      },
      select: {
        id: true,
        publishedAt: true,
        deadline: true,
        opensAt: true,
        startsAt: true,
        endsAt: true,
        updatedAt: true,
        status: true,
        title: true,
        relationshipType: true,
        officialSourceUrl: true,
        verificationStatus: true,
        lastVerifiedAt: true,
      },
    });

    if (!existingOpportunity) {
      return {
        fieldErrors: {},
        formError: "Opportunity could not be found.",
        values: validation.values,
      };
    }

    const times = {
      deadline: retainKnownTime(
        validation.data.deadline,
        existingOpportunity.deadline,
      ),
      opensAt: retainKnownTime(
        validation.data.opensAt,
        existingOpportunity.opensAt,
      ),
      startsAt: retainKnownTime(
        validation.data.startsAt,
        existingOpportunity.startsAt,
      ),
      endsAt: retainKnownTime(
        validation.data.endsAt,
        existingOpportunity.endsAt,
      ),
    };
    if (
      (times.opensAt && times.deadline && times.deadline < times.opensAt) ||
      (times.startsAt && times.endsAt && times.endsAt < times.startsAt)
    ) {
      return {
        fieldErrors: {},
        formError:
          "These dates conflict with a saved opening, deadline or program time. Review the dates before saving.",
        values: validation.values,
      };
    }
    const saved = await prisma.opportunity.updateMany({
      where: {
        id: opportunityId,
        updatedAt: existingOpportunity.updatedAt,
        visibility: "PUBLIC_DIRECTORY",
        organization: { isSystemPlaceholder: false },
      },
      data: {
        ...validation.data,
        ...times,
        publishedAt:
          validation.data.status === "PUBLISHED" &&
          !existingOpportunity.publishedAt
            ? publishedAt
            : undefined,
      },
    });
    if (saved.count !== 1)
      return {
        fieldErrors: {},
        formError: "The opportunity changed. Reload it before saving.",
        values: validation.values,
      };
    await createAuditLog({
      action: "OPPORTUNITY_UPDATED",
      actorId,
      entityId: opportunityId,
      entityType: "Opportunity",
      metadata: {
        newStatus: validation.data.status,
        previousStatus: existingOpportunity.status,
        title: validation.data.title,
      },
    });

    revalidateAdminOpportunityPaths();
    redirect(`/dashboard/admin/opportunities/${opportunityId}/edit?saved=1`);
  }

  const opportunity = await prisma.opportunity.create({
    data: {
      ...validation.data,
      publishedAt,
      sourceType: "FP_CATALOG",
      visibility: "PUBLIC_DIRECTORY",
    },
    select: {
      id: true,
    },
  });
  await createAuditLog({
    action: "OPPORTUNITY_CREATED",
    actorId,
    entityId: opportunity.id,
    entityType: "Opportunity",
    metadata: {
      organizationId: validation.data.organizationId,
      status: validation.data.status,
      title: validation.data.title,
    },
  });

  revalidateAdminOpportunityPaths();
  redirect(`/dashboard/admin/opportunities/${opportunity.id}/edit?saved=1`);
}

export async function createPartnerOrganization(
  _previousState: PartnerOrganizationActionState,
  formData: FormData,
): Promise<PartnerOrganizationActionState> {
  const { userId } = await assertAdminAccess();
  const actorId = await getActorIdFromClerkUserId(userId);
  const rateLimit = await enforceRateLimit({
    action: "admin_mutation",
    identifier: `user:${userId}`,
    limit: 100,
    windowSeconds: 60 * 60,
  });

  const validation = validatePartnerOrganizationForm(formData);

  if (!validation.success) {
    return {
      fieldErrors: validation.errors,
      formError: "Please fix the highlighted fields.",
      values: validation.values,
    };
  }

  if (!rateLimit.allowed) {
    return {
      fieldErrors: {},
      formError: formatRateLimitMessage(rateLimit),
      values: validation.values,
    };
  }

  if (isStudentExternalOrganizationName(validation.data.name)) {
    return {
      fieldErrors: {
        name: "Choose a different organization name.",
      },
      formError: "This organization name is reserved for private workspaces.",
      values: validation.values,
    };
  }

  const redirectTo = safeInternalPath(
    getString(formData, "redirectTo"),
    "/dashboard/admin/opportunities/new",
  );

  let organizationId: string;

  try {
    const organization = await prisma.partnerOrganization.create({
      data: { ...validation.data, isSystemPlaceholder: false },
      select: {
        id: true,
      },
    });

    organizationId = organization.id;
  } catch {
    return {
      fieldErrors: {
        name: "Use a unique organization name.",
      },
      formError: "Partner organization could not be created.",
      values: validation.values,
    };
  }

  await createAuditLog({
    action: "PARTNER_ORGANIZATION_CREATED",
    actorId,
    entityId: organizationId,
    entityType: "PartnerOrganization",
    metadata: {
      name: validation.data.name,
      status: validation.data.status,
    },
  });

  revalidateAdminOpportunityPaths();
  // The enhanced form can add the returned host without abandoning a listing.
  // Keep the original redirect for unenhanced submissions.
  if (getString(formData, "returnToEditor") === "1") {
    return {
      ...emptyPartnerOrganizationActionState,
      createdOrganization: { id: organizationId, name: validation.data.name },
    };
  }
  redirect(listingResultPath(redirectTo, "partnerCreated", "1"));
}

async function updateOpportunityStatus(
  formData: FormData,
  status: "PUBLISHED" | "ARCHIVED" | "CLOSED",
) {
  const { userId } = await assertAdminAccess();
  const actorId = await getActorIdFromClerkUserId(userId);

  const opportunityId = getString(formData, "opportunityId");
  const redirectTo = safeInternalPath(
    getString(formData, "redirectTo"),
    "/dashboard/admin/opportunities",
  );
  const rateLimit = await enforceRateLimit({
    action: "admin_mutation",
    identifier: `user:${userId}`,
    limit: 100,
    windowSeconds: 60 * 60,
  });

  if (!rateLimit.allowed) {
    redirect(listingErrorPath(redirectTo, formatRateLimitMessage(rateLimit)));
  }

  if (opportunityId) {
    const opportunity = await prisma.opportunity.findFirst({
      where: {
        id: opportunityId,
        organization: { isSystemPlaceholder: false },
        visibility: "PUBLIC_DIRECTORY",
      },
      select: {
        id: true,
        status: true,
        title: true,
        relationshipType: true,
        officialSourceUrl: true,
        verificationStatus: true,
        lastVerifiedAt: true,
        organization: {
          select: {
            members: {
              select: {
                userId: true,
              },
            },
            name: true,
            verificationStatus: true,
          },
        },
      },
    });

    if (!opportunity) {
      revalidateAdminOpportunityPaths();
      redirect(redirectTo);
    }

    if (status === "PUBLISHED") {
      const organizationReadiness = validateOpportunityOrganizationReadiness({
        organizationVerificationStatus:
          opportunity.organization.verificationStatus,
        status,
      });

      if (!organizationReadiness.ready) {
        redirect(
          listingErrorPath(redirectTo, organizationReadiness.errors.join(" ")),
        );
      }

      const readiness = validateOpportunityPublishReadiness(opportunity);
      if (!readiness.ready) {
        redirect(listingErrorPath(redirectTo, readiness.errors.join(" ")));
      }
    }

    await prisma.opportunity.update({
      where: {
        id: opportunityId,
      },
      data: {
        status,
        publishedAt: status === "PUBLISHED" ? new Date() : undefined,
        availabilityStatus:
          status === "ARCHIVED"
            ? "ARCHIVED"
            : status === "CLOSED"
              ? "CLOSED"
              : undefined,
        verificationStatus: status === "ARCHIVED" ? "ARCHIVED" : undefined,
      },
    });
    await Promise.all([
      createNotifications(
        opportunity.organization.members.map((member) => member.userId),
        {
          body: `${opportunity.title} was updated to ${status}.`,
          title: "Opportunity status updated",
        },
      ),
      createAuditLog({
        action: `OPPORTUNITY_${status}`,
        actorId,
        entityId: opportunity.id,
        entityType: "Opportunity",
        metadata: {
          newStatus: status,
          organizationName: opportunity.organization.name,
          previousStatus: opportunity.status,
          title: opportunity.title,
        },
      }),
    ]);
  }

  revalidateAdminOpportunityPaths();
  redirect(redirectTo);
}

export async function publishOpportunity(formData: FormData) {
  await updateOpportunityStatus(formData, "PUBLISHED");
}

export async function archiveOpportunity(formData: FormData) {
  await updateOpportunityStatus(formData, "ARCHIVED");
}

export async function closeOpportunity(formData: FormData) {
  await updateOpportunityStatus(formData, "CLOSED");
}
