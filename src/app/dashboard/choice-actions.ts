"use server";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { assertPartnerAccess } from "@/lib/partner/authorization";
import {
  type ChoiceCursor,
  getOrganizationChoices,
  getPartnerOrganizationChoices,
  getOpportunityChoices,
} from "@/lib/dashboard/catalog-choices";

// Authorize every request. The client may suggest a search and a position,
// never a role, organization scope or trusted label.
export async function searchOrganizations(query: string, page: number) {
  await assertAdminAccess();
  return getOrganizationChoices(false, { query, page });
}
export async function searchVerifiedOrganizations(query: string, page: number) {
  await assertAdminAccess();
  return getOrganizationChoices(true, { query, page });
}
export async function searchAdminOpportunities(
  query: string,
  page: number,
  cursor?: ChoiceCursor,
) {
  await assertAdminAccess();
  return getOpportunityChoices({ role: "admin" }, { query, page, cursor });
}
export async function searchPartnerOpportunities(query: string, page: number) {
  const { user } = await assertPartnerAccess();
  return getOpportunityChoices(
    { role: "partner", userId: user.id },
    { query, page },
  );
}

export async function searchPartnerOrganizations(query: string, page: number) {
  const { user } = await assertPartnerAccess();
  return getPartnerOrganizationChoices(user.id, { query, page });
}
