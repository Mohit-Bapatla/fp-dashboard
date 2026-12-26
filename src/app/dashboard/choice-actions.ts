"use server";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { assertPartnerAccess } from "@/lib/partner/authorization";
import {
  getOrganizationChoices,
  getOpportunityChoices,
} from "@/lib/dashboard/catalog-choices";

// Each request independently authorizes the viewer. Only the search string
// and page can originate at the client, never a role or organization scope.
export async function searchOrganizations(query: string, page: number) {
  await assertAdminAccess();
  return getOrganizationChoices(false, { query, page });
}
export async function searchVerifiedOrganizations(query: string, page: number) {
  await assertAdminAccess();
  return getOrganizationChoices(true, { query, page });
}
export async function searchAdminOpportunities(query: string, page: number) {
  await assertAdminAccess();
  return getOpportunityChoices({ role: "admin" }, { query, page });
}
export async function searchPartnerOpportunities(query: string, page: number) {
  const { userId } = await assertPartnerAccess();
  return getOpportunityChoices(
    { role: "partner", clerkUserId: userId },
    { query, page },
  );
}
