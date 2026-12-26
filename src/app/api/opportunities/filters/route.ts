import {
  isDirectoryFacet,
  publicFacetSuggestions,
} from "@/lib/public/directory-facets";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex",
};

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const field = params.get("field") ?? "";
  const term = params.get("q")?.trim() ?? "";
  if (
    !isDirectoryFacet(field) ||
    !term ||
    term.length > 256 ||
    term.includes("\0")
  )
    return Response.json([], { status: 400, headers });
  const values = await publicFacetSuggestions(field, term);
  return Response.json(values, { headers });
}
