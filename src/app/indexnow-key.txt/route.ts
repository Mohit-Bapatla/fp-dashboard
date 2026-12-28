// Public proof of host ownership only. This endpoint cannot submit URLs.
export const dynamic = "force-dynamic";
export function GET() {
  const key = process.env.INDEXNOW_KEY ?? "";
  if (
    process.env.VERCEL_ENV !== "production" ||
    !/^[a-zA-Z0-9-]{8,128}$/.test(key)
  )
    return new Response(null, { status: 404 });
  return new Response(key, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
