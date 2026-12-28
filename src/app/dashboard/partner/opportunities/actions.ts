"use server";
import { retainKnownTime } from "@/lib/opportunities/calendar-input";
import {
  partnerOrganizationWhere,
  whenPartnerRecordExists,
  partnerOpportunityWhere,
} from "@/lib/partner/membership";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { listingErrorPath } from "@/app/dashboard/listing-feedback";
import { safeInternalPath } from "@/lib/security/safe-url";

import { createAuditLog } from "@/lib/audit/audit-log";
import type { PartnerOpportunityActionState } from "@/lib/partner/opportunity-validation";
import { prisma } from "@/lib/db/prisma";
import {
  createNotifications,
  getUsersByRoles,
} from "@/lib/notifications/notifications";
import { getCurrentPartnerContext } from "@/lib/partner/context";
import { validatePartnerOpportunityForm } from "@/lib/partner/opportunity-validation";
import {
  enforceRateLimit,
  formatRateLimitMessage,
} from "@/lib/security/rate-limit";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function revalidatePartnerOpportunityPaths() {
  revalidatePath("/dashboard/partner");
  revalidatePath("/dashboard/partner/opportunities");
  revalidatePath("/dashboard/admin/opportunities");
  revalidatePath("/dashboard/notifications");
}

export async function savePartnerOpportunity(
  _previousState: PartnerOpportunityActionState,
  formData: FormData,
): Promise<PartnerOpportunityActionState> {
  const context = await getCurrentPartnerContext();
  const validation = validatePartnerOpportunityForm(formData);
  const rateLimit = await enforceRateLimit({
    action: "partner_mutation",
    identifier: `user:${context.user.id}`,
    limit: 100,
    windowSeconds: 60 * 60,
  });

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

  const manageableOrganization = await prisma.partnerOrganization.findFirst({
    where: {
      id: validation.data.organizationId,
      ...partnerOrganizationWhere(context.user.id),
    },
    select: {
      id: true,
    },
  });

  if (!manageableOrganization) {
    return {
      fieldErrors: {
        organizationId: "Choose one of your linked organizations.",
      },
      formError: "You cannot manage opportunities for that organization.",
      values: validation.values,
    };
  }

  const opportunityId = validation.values.opportunityId;
  const { organizationId, ...listing } = validation.data;
  const organization = {
    connect: {
      id: organizationId,
      ...partnerOrganizationWhere(context.user.id),
    },
  };
  const stale = {
    fieldErrors: {},
    formError:
      "The opportunity or organization changed. Reload the page and try again.",
    values: validation.values,
  };

  if (opportunityId) {
    const existingOpportunity = await prisma.opportunity.findFirst({
      where: {
        id: opportunityId,
        ...partnerOpportunityWhere(context.user.id),
      },
      select: {
        id: true,
        deadline: true,
        updatedAt: true,
        status: true,
      },
    });

    if (!existingOpportunity) {
      return {
        fieldErrors: {},
        formError: "Opportunity could not be found.",
        values: validation.values,
      };
    }

    if (
      existingOpportunity.status !== "DRAFT" &&
      existingOpportunity.status !== "REJECTED"
    ) {
      return {
        fieldErrors: {},
        formError: "Only draft or rejected opportunities can be edited.",
        values: validation.values,
      };
    }

    const saved = await whenPartnerRecordExists(
      prisma.opportunity.update({
        where: {
          id: existingOpportunity.id,
          status: existingOpportunity.status,
          updatedAt: existingOpportunity.updatedAt,
          ...partnerOpportunityWhere(context.user.id),
        },
        data: {
          ...listing,
          deadline: retainKnownTime(
            listing.deadline,
            existingOpportunity.deadline,
          ),
          organization,
        },
        select: { id: true },
      }),
    );
    if (!saved) return stale;
    await createAuditLog({
      action: "OPPORTUNITY_UPDATED",
      actorId: context.user.id,
      entityId: existingOpportunity.id,
      entityType: "Opportunity",
      metadata: {
        newStatus: existingOpportunity.status,
        previousStatus: existingOpportunity.status,
        source: "partner",
        title: validation.data.title,
      },
    });

    revalidatePartnerOpportunityPaths();
    redirect(
      `/dashboard/partner/opportunities/${existingOpportunity.id}/edit?saved=1`,
    );
  }

  const opportunity = await whenPartnerRecordExists(
    prisma.opportunity.create({
      data: {
        ...listing,
        organization,
        sourceType: "FP_CATALOG",
        status: "DRAFT",
        visibility: "PUBLIC_DIRECTORY",
      },
      select: {
        id: true,
      },
    }),
  );
  if (!opportunity) return stale;
  await createAuditLog({
    action: "OPPORTUNITY_CREATED",
    actorId: context.user.id,
    entityId: opportunity.id,
    entityType: "Opportunity",
    metadata: {
      organizationId: validation.data.organizationId,
      source: "partner",
      status: "DRAFT",
      title: validation.data.title,
    },
  });

  revalidatePartnerOpportunityPaths();
  redirect(`/dashboard/partner/opportunities/${opportunity.id}/edit?saved=1`);
}

export async function submitPartnerOpportunityForApproval(formData: FormData) {
  const context = await getCurrentPartnerContext();
  const opportunityId = getString(formData, "opportunityId");
  const redirectTo = safeInternalPath(
    getString(formData, "redirectTo"),
    "/dashboard/partner/opportunities",
  );
  const rateLimit = await enforceRateLimit({
    action: "partner_mutation",
    identifier: `user:${context.user.id}`,
    limit: 100,
    windowSeconds: 60 * 60,
  });

  if (!opportunityId) {
    redirect("/dashboard/partner/opportunities");
  }

  if (!rateLimit.allowed) {
    redirect(listingErrorPath(redirectTo, formatRateLimitMessage(rateLimit)));
  }

  const opportunity = await prisma.opportunity.findFirst({
    where: {
      id: opportunityId,
      ...partnerOpportunityWhere(context.user.id),
      status: {
        in: ["DRAFT", "REJECTED"],
      },
    },
    select: {
      id: true,
      title: true,
    },
  });

  if (opportunity) {
    const saved = await prisma.opportunity.updateMany({
      where: {
        id: opportunity.id,
        status: { in: ["DRAFT", "REJECTED"] },
        ...partnerOpportunityWhere(context.user.id),
      },
      data: { status: "PENDING_APPROVAL" },
    });
    if (saved.count !== 1) redirect(redirectTo);
    const adminUsers = await getUsersByRoles(["ADMIN", "SUPER_ADMIN"]);

    await Promise.all([
      createNotifications(
        adminUsers.map((adminUser) => adminUser.id),
        {
          body: `${opportunity.title} was submitted for approval.`,
          title: "Opportunity awaiting approval",
        },
      ),
      createAuditLog({
        action: "OPPORTUNITY_SUBMITTED_FOR_APPROVAL",
        actorId: context.user.id,
        entityId: opportunity.id,
        entityType: "Opportunity",
        metadata: {
          newStatus: "PENDING_APPROVAL",
          title: opportunity.title,
        },
      }),
    ]);
  }

  revalidatePartnerOpportunityPaths();
  redirect(redirectTo);
}

async function updatePublishedPartnerOpportunityStatus(
  formData: FormData,
  status: "ARCHIVED" | "CLOSED",
) {
  const context = await getCurrentPartnerContext();
  const opportunityId = getString(formData, "opportunityId");
  const redirectTo = safeInternalPath(
    getString(formData, "redirectTo"),
    "/dashboard/partner/opportunities",
  );
  const rateLimit = await enforceRateLimit({
    action: "partner_mutation",
    identifier: `user:${context.user.id}`,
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
        ...partnerOpportunityWhere(context.user.id),
        status: "PUBLISHED",
      },
      select: {
        id: true,
        status: true,
        title: true,
      },
    });

    if (opportunity) {
      const saved = await prisma.opportunity.updateMany({
        where: {
          id: opportunity.id,
          status: "PUBLISHED",
          ...partnerOpportunityWhere(context.user.id),
        },
        data: { status },
      });
      if (saved.count !== 1) redirect(redirectTo);
      await createAuditLog({
        action: `OPPORTUNITY_${status}`,
        actorId: context.user.id,
        entityId: opportunity.id,
        entityType: "Opportunity",
        metadata: {
          newStatus: status,
          previousStatus: opportunity.status,
          source: "partner",
          title: opportunity.title,
        },
      });
    }
  }

  revalidatePartnerOpportunityPaths();
  redirect(redirectTo);
}

export async function archivePartnerOpportunity(formData: FormData) {
  await updatePublishedPartnerOpportunityStatus(formData, "ARCHIVED");
}

export async function closePartnerOpportunity(formData: FormData) {
  await updatePublishedPartnerOpportunityStatus(formData, "CLOSED");
}
