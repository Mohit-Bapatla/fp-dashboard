"use server";

import { revalidatePath } from "next/cache";

import { createAuditLog } from "@/lib/audit/audit-log";
import { prisma } from "@/lib/db/prisma";
import {
  refreshEmbeddings,
  type EmbeddingRefreshResult,
  type EmbeddingRefreshScope,
} from "@/lib/matching/embedding-refresh";
import { readEmbeddingScope } from "@/lib/matching/embedding-scopes";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

export type EmbeddingRefreshActionState = {
  error: string | null;
  result: EmbeddingRefreshResult | null;
  scope?: EmbeddingRefreshScope;
};

export async function refreshEmbeddingsAction(
  _previousState: EmbeddingRefreshActionState,
  formData: FormData,
): Promise<EmbeddingRefreshActionState> {
  const access = await assertPlacementQueueAccess();
  const scope = readEmbeddingScope(formData);
  if (!scope) {
    return { error: "Choose one group of records to refresh.", result: null };
  }
  const actor = await prisma.user.findUnique({
    where: {
      clerkUserId: access.userId,
    },
    select: {
      id: true,
    },
  });

  try {
    const result = await refreshEmbeddings(scope);

    await createAuditLog({
      action: "EMBEDDINGS_REFRESHED",
      actorId: actor?.id ?? null,
      entityType: "EmbeddingRecord",
      metadata: {
        result,
        scope,
      },
    });

    revalidatePath("/dashboard/staff/embeddings");
    revalidatePath("/dashboard/admin/recommendation-evaluation");

    return {
      error: null,
      result,
      scope,
    };
  } catch {
    return {
      error:
        "The refresh could not finish. Check coverage before retrying in case some records were updated.",
      scope,
      result: null,
    };
  }
}
