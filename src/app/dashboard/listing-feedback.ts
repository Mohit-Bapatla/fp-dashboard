// Keep the active page and filters when a status change needs correction.
export function listingErrorPath(path: string, message: string) {
  const separator = path.includes("?") ? "&" : "?";
  return path + separator + "error=" + encodeURIComponent(message);
}
