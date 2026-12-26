import { getMapLocations, parseMapQuery } from "@/lib/public/location-map";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex",
};

export async function GET(request: Request) {
  const query = parseMapQuery(new URL(request.url).searchParams);
  if (!query)
    return Response.json(
      { error: "Invalid location filter." },
      { status: 400, headers },
    );
  const result = await getMapLocations(query);
  return Response.json(result, { headers });
}
