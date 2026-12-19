import { redirect } from "next/navigation";
import { fields, filterChoices } from "@/components/campus/discover/filters";
import { SwipeDeck } from "@/components/campus/deck";
import { discoverSelect, toListing } from "@/components/campus/listing";
import { prisma } from "@/lib/db/prisma";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
import { updateDiscoverSave } from "../saved/actions";

export const metadata = { title: "Discover opportunities" };

type DiscoverSearchParams = Record<string, string | string[] | undefined>;

// Preserve only deck controls, never a caller-supplied navigation target.
// Dynamic choices (city, specialty, format and pay) are checked against the
// visible rows by readFilters once the student's profile is complete.
function discoverQuery(params: DiscoverSearchParams) {
  const query = new URLSearchParams();
  function value(key: string) {
    const raw = params[key];
    return (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  }
  const keyword = value("q").slice(0, 120);
  if (keyword) query.set("q", keyword);

  const options = filterChoices([]);
  for (const field of fields) {
    const selection = value(field);
    if (!selection || selection.length > 240) continue;
    const choices = options[field];
    if (!choices.length || choices.some(([option]) => option === selection)) {
      query.set(field, selection);
    }
  }
  const card = value("card");
  if (/^[a-zA-Z0-9_-]{1,128}$/.test(card)) query.set("card", card);
  else if (value("reviewed") === "all") query.set("reviewed", "all");
  return query;
}

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<DiscoverSearchParams>;
}) {
  const { userId } = await assertStudentAccess();
  const student = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(student.studentProfile);
  const query = discoverQuery(await searchParams);
  if (!profile) {
    const returnTo =
      "/dashboard/student/discover" + (query.size ? "?" + query : "");
    redirect(
      "/dashboard/student/onboarding?" + new URLSearchParams({ returnTo }),
    );
  }

  const now = new Date();
  const [items, saved] = await Promise.all([
    prisma.opportunity.findMany({
      where: studentDirectoryOpportunityWhere(now),
      orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
      select: discoverSelect,
    }),
    prisma.savedOpportunity.findMany({
      where: { studentProfileId: profile.id, dismissedAt: null },
      select: { opportunityId: true },
    }),
  ]);

  const visible = new Set(items.map((item) => item.id));
  const initial = saved
    .map((record) => record.opportunityId)
    .filter((id) => visible.has(id));

  return (
    <SwipeDeck
      rows={items.map((item) => toListing(item, profile, now))}
      initial={initial}
      initialQuery={query.toString()}
      asOf={now.getTime()}
      persistAction={updateDiscoverSave}
    />
  );
}
