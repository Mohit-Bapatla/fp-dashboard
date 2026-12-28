import { sitemapResponse } from "@/lib/public/search-xml";
export const dynamic = "force-dynamic";
export function GET() {
  return sitemapResponse();
}
