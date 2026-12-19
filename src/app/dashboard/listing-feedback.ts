import { isSafeInternalPath } from "@/lib/security/safe-url";

// Keep navigation state but never accept the destination or a previous
// success/error message from a form's hidden return field.
export function listingReturnPath(
  value: string,
  pathname: string,
  filterKeys: readonly string[],
) {
  if (!isSafeInternalPath(value)) return pathname;
  const url = new URL(value, "https://dashboard.invalid");
  if (url.pathname !== pathname) return pathname;

  const filters = new URLSearchParams();
  for (const key of [...filterKeys, "page"]) {
    const term = url.searchParams.get(key);
    if (term) filters.set(key, term);
  }
  const query = filters.toString();
  return query ? pathname + "?" + query : pathname;
}

export function listingResultPath(path: string, key: string, value: string) {
  const url = new URL(
    isSafeInternalPath(path) ? path : "/dashboard",
    "https://dashboard.invalid",
  );
  url.searchParams.set(key, value);
  const destination =
    url.pathname + url.search.replaceAll("+", "%20") + url.hash;
  return isSafeInternalPath(destination) ? destination : "/dashboard";
}

export function listingErrorPath(path: string, message: string) {
  return listingResultPath(path, "error", message);
}
