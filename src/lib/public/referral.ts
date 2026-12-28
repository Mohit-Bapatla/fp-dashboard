import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

function key() {
  return process.env.DISCOVER_REFERRAL_SECRET || process.env.CLERK_SECRET_KEY;
}
function sign(input: string) {
  return createHmac("sha256", key()!)
    .update("discover:referral:v1:" + input)
    .digest("base64url")
    .slice(0, 16);
}

// Campaign labels are assigned by administrators and never appear in links.
export function issueReferral(
  owner: string,
  channel: "s" | "c" | "a" | "h" = "s",
  campaign = "",
) {
  if (
    !owner ||
    !key() ||
    (channel !== "s" && !/^[a-z0-9-]{2,36}$/.test(campaign))
  )
    return null;
  const payload =
    channel +
    sign(
      channel === "s"
        ? "student:" + owner
        : "campaign:" + channel + ":" + campaign,
    );
  return payload + sign("signature:" + payload);
}

export function verifiedReferral(
  value: string | null | undefined,
  viewerClerkId?: string | null,
) {
  if (!value || !key() || !/^[scah][A-Za-z0-9_-]{32}$/.test(value)) return null;
  const expected = sign("signature:" + value.slice(0, 17));
  if (!timingSafeEqual(Buffer.from(value.slice(17)), Buffer.from(expected)))
    return null;
  if (viewerClerkId && issueReferral(viewerClerkId) === value) return null;
  return value;
}
