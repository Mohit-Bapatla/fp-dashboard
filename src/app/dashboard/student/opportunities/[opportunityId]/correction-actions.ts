"use server";
import { revalidatePath } from "next/cache";
import { createAuditLog } from "@/lib/audit/audit-log";
import { prisma } from "@/lib/db/prisma";
import { optionalSafeExternalUrl } from "@/lib/security/safe-url";
import { studentReadOnlyOpportunityWhere } from "@/lib/opportunities/student-visibility";
import {
  enforceRateLimit,
  formatRateLimitMessage,
} from "@/lib/security/rate-limit";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
const categories = [
  "BROKEN_LINK",
  "INCORRECT_DEADLINE",
  "ELIGIBILITY_ERROR",
  "PROGRAM_CLOSED",
  "DUPLICATE",
  "OTHER",
] as const;
const value = (data: FormData, key: string) => {
  const v = data.get(key);
  return typeof v === "string" ? v.trim() : "";
};
export async function reportIncorrectOpportunity(formData: FormData) {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const opportunityId = value(formData, "opportunityId"),
    rawCategory = value(formData, "category"),
    details = value(formData, "details").slice(0, 2000),
    sourceUrl = value(formData, "sourceUrl");
  const category = categories.includes(
    rawCategory as (typeof categories)[number],
  )
    ? (rawCategory as (typeof categories)[number])
    : "OTHER";
  const failed = (error: string) => ({
    success: false as const,
    error,
    values: { category, details },
  });
  if (!getCompletedStudentProfile(user.studentProfile))
    return failed("Complete your profile before sending a report.");
  if (!opportunityId) return failed("Return to the opportunity and try again.");
  if (!optionalSafeExternalUrl(sourceUrl))
    return failed(
      "Use a public HTTP or HTTPS address without credentials, or leave the source blank.",
    );
  const rate = await enforceRateLimit({
    action: "opportunity_correction_report",
    identifier: `user:${user.id}`,
    limit: 10,
    windowSeconds: 3600,
  });
  if (!rate.allowed) return failed(formatRateLimitMessage(rate));
  const opportunity = await prisma.opportunity.findFirst({
    where: studentReadOnlyOpportunityWhere(opportunityId),
    select: { id: true },
  });
  if (!opportunity)
    return failed("This opportunity is unavailable for review.");
  const report = await prisma.opportunityCorrectionReport.create({
    data: {
      opportunityId,
      reporterId: user.id,
      category,
      details: details || null,
      sourceUrl: sourceUrl || null,
    },
    select: { id: true },
  });
  await createAuditLog({
    action: "OPPORTUNITY_CORRECTION_REPORTED",
    actorId: user.id,
    entityId: report.id,
    entityType: "OpportunityCorrectionReport",
    metadata: { opportunityId, category },
  });
  revalidatePath(`/dashboard/student/opportunities/${opportunityId}`);
  return { success: true as const };
}
