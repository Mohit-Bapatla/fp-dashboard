import { getSearchTerm } from "@/lib/pagination";

export const dashboardSearchLimit = 120;

export function dashboardSearch(value: string | string[] | undefined) {
  return getSearchTerm(value)
    .replaceAll("\0", "")
    .slice(0, dashboardSearchLimit);
}

// Prisma contains uses LIKE. Operators looking for a literal percent,
// underscore or backslash should not receive a wildcard match.
export function literalContains(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}
