"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { embeddingTypes } from "@/lib/matching/embedding-query";
import {
  refreshEmbeddings,
  type EmbeddingRefreshResult,
  type EmbeddingRefreshScope,
} from "@/lib/matching/embedding-refresh";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

export type EmbeddingRefreshActionState = {
  error: string | null;
  result: EmbeddingRefreshResult | null;
};

export async function refreshEmbeddingsAction(
  _previousState: EmbeddingRefreshActionState,
  formData: FormData,
): Promise<EmbeddingRefreshActionState> {
  const access = await assertPlacementQueueAccess();
  const options: EmbeddingRefreshScope[] = ["all", ...embeddingTypes];
  const scope = options.find((value) => value === formData.get("scope"));
  if (!scope) return { result: null, error: "Choose a refresh scope." };
  try {
    const actor = await prisma.user.findUnique({
      where: { clerkUserId: access.userId },
      select: { id: true, role: true },
    });
    if (!actor || !["STAFF", "ADMIN", "SUPER_ADMIN"].includes(actor.role))
      return { result: null, error: "Staff access is required." };
    const result = await refreshEmbeddings(scope, actor.id);
    if (!result.busy) {
      revalidatePath("/dashboard/staff/embeddings");
      revalidatePath("/dashboard/admin/recommendation-evaluation");
    }
    return { error: null, result };
  } catch {
    // Do not surface provider, query or profile details through form errors.
    return {
      error:
        "The batch could not finish. Check coverage and try again in one minute.",
      result: null,
    };
  }
}
