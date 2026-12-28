import { feedResponse } from "@/lib/public/search-xml";
export const dynamic = "force-dynamic";
export function GET() {
  return feedResponse();
}
