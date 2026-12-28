import type { EmbeddingRefreshScope } from "./embedding-refresh";

export const embeddingScopes = {
  OPPORTUNITY: "Opportunities",
  STUDENT_PROFILE: "Student profiles",
  RESUME: "Résumés",
  PARTNER_ORGANIZATION: "Partner organizations",
  all: "All supported records",
} satisfies Record<EmbeddingRefreshScope, string>;

/** Never expand an absent or ambiguous selection into a request for every record. */
export function readEmbeddingScope(
  formData: FormData,
): EmbeddingRefreshScope | null {
  const scopes = formData.getAll("scope");
  const [value] = scopes;
  return scopes.length === 1 &&
    typeof value === "string" &&
    Object.hasOwn(embeddingScopes, value)
    ? (value as EmbeddingRefreshScope)
    : null;
}
