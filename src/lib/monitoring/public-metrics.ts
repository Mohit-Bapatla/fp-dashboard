import { publicRoutes } from "@/lib/public/routes";

const allowed = new Set<string>([...publicRoutes, "/explore", "/resources"]);

// The scripts may outlive the layout during a soft navigation. Check every
// event, including late vitals, before it can leave the browser.
export function sanitizePublicMetric<T extends { url: string; route?: string }>(
  event: T,
  origin: string,
): T | null {
  try {
    const url = new URL(event.url, origin);
    if (url.origin !== origin || !allowed.has(url.pathname)) return null;
    return {
      ...event,
      url: origin + url.pathname,
      ...(event.route === undefined ? {} : { route: url.pathname }),
    };
  } catch {
    return null;
  }
}
