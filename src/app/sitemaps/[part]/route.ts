import { sitemapResponse } from "@/lib/public/search-xml";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ part: string }> },
) {
  return sitemapResponse((await params).part);
}
