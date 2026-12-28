import "server-only";

import { assertPartnerAccess } from "@/lib/partner/authorization";
import { getPartnerOverview } from "@/lib/partner/membership";

export async function getCurrentPartnerContext() {
  const { user } = await assertPartnerAccess();
  return { user };
}

export async function getCurrentPartnerOverview() {
  const { user } = await getCurrentPartnerContext();
  const overview = await getPartnerOverview(user.id);
  return { user, ...overview };
}
