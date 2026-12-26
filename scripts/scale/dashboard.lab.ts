// Local PostgreSQL only. All writes target one guarded, throwaway transaction.
// No authentication, mail, scheduled jobs or notification endpoints are invoked.
import { resolve } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, expect, test, vi } from "vitest";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";

import {
  getOpportunityChoices,
  getOrganizationChoices,
} from "@/lib/dashboard/catalog-choices";
import {
  getAdminPartnerSummaries,
  getPendingPartnerLinks,
} from "@/lib/admin/partner-summary";
import { getAdminOpportunityPage } from "@/lib/admin/opportunity-page";
import { submittedApplicationScope } from "@/lib/applications/submission";
import {
  getPartnerMembershipPage,
  getPartnerOverview,
  partnerOpportunityWhere,
  partnerOrganizationWhere,
  whenPartnerRecordExists,
} from "@/lib/partner/membership";
import { getPartnerOrganizationChoices } from "@/lib/dashboard/catalog-choices";
import { getModerationPage } from "@/lib/moderation/queue";
import { getRecommendationReport } from "@/lib/analytics/recommendation-report";
import { getAdvancedAnalytics } from "@/lib/analytics/advanced-analytics";
import {
  getAdminOpportunityVolume,
  getPartnerOpportunityVolume,
  getPartnerAverageReviewDays,
} from "@/lib/analytics/opportunity-volume";
import { getStudentProfileCompletion } from "@/lib/student/profile-completion";
const fixture = vi.hoisted(() => ({
  tx: undefined as Prisma.TransactionClient | undefined,
}));
vi.mock("@/lib/db/prisma", () => ({
  get prisma() {
    if (!fixture.tx) throw Error("Lab transaction required");
    return fixture.tx;
  },
}));

const db = new PrismaClient({
  adapter: new PrismaPg({
    database: "fp_scale_1000",
    user: "fp_lab",
    host: resolve(".scale/sock"),
    port: 58417,
    max: 1,
  }),
});
afterAll(async () => db.$disconnect());

async function guard(client: Prisma.TransactionClient) {
  const identity = await client.$queryRaw`
    SELECT current_database() AS db, current_user AS role, current_setting('data_directory') AS path,
      inet_server_addr() IS NULL AND current_setting('listen_addresses') = '' AS local`;
  expect(identity).toEqual([
    {
      db: "fp_scale_1000",
      role: "fp_lab",
      path: resolve(".scale/pg"),
      local: true,
    },
  ]);
}

const partner = "lab-reporting-partner";
const other = "lab-reporting-other";
const placeholder = "lab-reporting-placeholder";
const listings = Array.from({ length: 24 }, (_, i) => ({
  id: "reported-" + (i + 1),
  title: "Reported " + (i + 1),
  organizationId: partner,
  type: "RESEARCH" as const,
}));
const now = Date.now();
const date = (daysAgo: number) => new Date(now - daysAgo * 86400000);

async function seedReports(tx: Prisma.TransactionClient) {
  await guard(tx);
  await tx.partnerOrganization.createMany({
    data: [partner, other, placeholder].map((id) => ({
      id,
      name: id,
      isSystemPlaceholder: id === placeholder,
      verificationStatus: "VERIFIED" as const,
    })),
  });
  await guard(tx);
  await tx.opportunity.createMany({
    data: [
      ...listings,
      {
        id: "hidden",
        title: "Private workspace",
        organizationId: partner,
        type: "RESEARCH",
        visibility: "STUDENT_PRIVATE",
        sourceType: "STUDENT_ADDED",
        studentOwnerProfileId: "profile-14",
        studentOrganizationName: "Lab private host",
        studentSourceUrlNormalized: "https://sample.example.org/private",
      },
      {
        id: "placeholder",
        title: "Placeholder workspace",
        organizationId: placeholder,
        type: "RESEARCH",
      },
      {
        id: "another",
        title: "Other host",
        organizationId: other,
        type: "RESEARCH",
      },
    ],
  });
  await guard(tx);
  await tx.user.createMany({
    data: [partner, other, placeholder].map((id) => ({
      id: "reporter-" + id,
      email: "lab-" + id + "@example.invalid",
      clerkUserId: "clerk-" + id,
      role: "PARTNER" as const,
    })),
  });
  await guard(tx);
  await tx.partnerMember.createMany({
    data: [partner, other, placeholder].map((id) => ({
      organizationId: id,
      userId: "reporter-" + id,
    })),
  });
  const applications: Prisma.ApplicationCreateManyInput[] = [];
  for (let i = 1; i <= 12; i++) {
    for (let j = 1; j <= i; j++) {
      applications.push({
        opportunityId: "reported-" + i,
        studentProfileId: "profile-" + j,
        status: j === 1 ? "ACCEPTED" : "SUBMITTED",
        submittedAt: date(5),
        reviewedAt: j === 1 ? (i === 1 ? date(7) : date(2)) : null,
      });
    }
  }
  for (let j = 1; j <= 20; j++) {
    for (const id of ["hidden", "placeholder", "reported-14", "reported-15"]) {
      if (id === "hidden" && j !== 14) continue;
      applications.push({
        opportunityId: id,
        studentProfileId: "profile-" + j,
        status: id === "reported-14" ? "DRAFT" : "INTERVIEW",
        submittedAt: id === "reported-15" ? null : date(6),
        reviewedAt: date(1),
      });
    }
  }
  applications.push({
    opportunityId: "another",
    studentProfileId: "profile-1",
    status: "INTERVIEW",
    submittedAt: date(42),
    reviewedAt: date(2),
  });
  await guard(tx);
  await tx.application.createMany({ data: applications });
  await guard(tx);
  await tx.studentProfile.updateMany({
    where: {
      id: { in: ["profile-1", "profile-2", "profile-3", "profile-14"] },
    },
    data: {
      school: "Lab School",
      careerGoals: "Example",
      availability: ["Summer"],
    },
  });
  await guard(tx);
  await tx.studentProfile.update({
    where: { id: "profile-3" },
    data: { school: "\u2009\t\n\u00a0\ufeff" },
  });
  await guard(tx);
  await tx.outreachTask.createMany({
    data: [0, 0, 1, 30, 40].map((offset, i) => ({
      title: "Lab task " + i,
      completedAt: date(offset),
    })),
  });
}

async function assertReports(tx: Prisma.TransactionClient) {
  const profiles = await tx.studentProfile.findMany({ take: 100 });
  const complete = profiles.filter(
    (p) => getStudentProfileCompletion(p).isComplete,
  );
  expect(complete).toHaveLength(3);
  const ranking = await getAdminOpportunityVolume({ kind: "overview" });
  expect(ranking.map((r) => r.applications)).toEqual([
    12, 11, 10, 9, 8, 7, 6, 5, 4, 3,
  ]);
  const report = await getAdvancedAnalytics("7d");
  expect(report.applicationFunnel.map((r) => r.value)).toEqual([
    78, 12, 12, 12,
  ]);
  expect(report.studentFunnel.slice(1).map((r) => r.value)).toEqual([
    complete.length,
    1,
    2,
  ]);
  expect(report.opportunityApplicantCounts.map((r) => r.value)).toEqual([
    12, 11, 10, 9, 8, 7, 6, 5, 4, 3,
  ]);
  expect(report.staffTaskCompletion.map((r) => r.value)).toEqual([1, 2]);
  const lifetime = await getAdvancedAnalytics("all");
  expect(lifetime.applicationFunnel.map((r) => r.value)).toEqual([
    79, 13, 13, 12,
  ]);
  expect(lifetime.staffTaskCompletion.map((r) => r.value)).toEqual([
    1, 1, 1, 2,
  ]);
  expect(await getPartnerOpportunityVolume("", 1)).toEqual([]);
  expect(
    await getPartnerOpportunityVolume("reporter-" + placeholder, 1),
  ).toEqual([]);
  expect(await getPartnerOpportunityVolume("' OR 1=1 --", 1)).toEqual([]);
  const first = await getPartnerOpportunityVolume("reporter-" + partner, 1);
  const second = await getPartnerOpportunityVolume("reporter-" + partner, 2);
  expect(first).toHaveLength(20);
  expect(second).toHaveLength(4);
  expect([...first, ...second].map((r) => r.id).sort()).toEqual(
    listings.map((l) => l.id).sort(),
  );
  expect(first.slice(0, 10)).toEqual(ranking);
  expect(
    await getPartnerOpportunityVolume("reporter-" + partner, "top"),
  ).toEqual(ranking);
  expect(await getPartnerAverageReviewDays("reporter-" + partner)).toBe(3);
  expect(await getPartnerAverageReviewDays("reporter-" + other)).toBe(40);
  expect(
    await getPartnerAverageReviewDays("reporter-" + placeholder),
  ).toBeNull();
  const draft = await tx.application.findFirstOrThrow({
    where: { status: "DRAFT" },
    select: { id: true },
  });
  await guard(tx);
  await tx.recommendationEvent.createMany({
    data: [
      {
        source: "reporting",
        eventType: "APPLICATION",
        applicationId: draft.id,
        matchScore: 59,
      },
      { source: "reporting", eventType: "APPLICATION", matchScore: 60 },
      { source: "reporting", eventType: "IMPRESSION", matchScore: 79 },
      { source: "reporting", eventType: "CLICK", matchScore: 80 },
      { source: "reporting", eventType: "SEARCH_RESULTS" },
    ],
  });
  expect(await getRecommendationReport()).toMatchObject({
    applications: 2,
    impressions: 1,
    clicks: 1,
    searchEvents: 1,
    low: 1,
    medium: 2,
    high: 1,
    scoreAverage: 69.5,
    applicationStatusCounts: [
      { label: "DRAFT", value: 1 },
      { label: "UNKNOWN", value: 1 },
    ],
  });
}

async function assertModeration(tx: Prisma.TransactionClient) {
  const term = "Review queue";
  const duplicate = "Possible duplicate title for organization";
  const updatedAt = new Date();
  await guard(tx);
  await tx.partnerOrganization.createMany({
    data: Array.from({ length: 24 }, (_, i) => ({
      id: "queue-host-" + i,
      name: `${term} ${i}`,
      verificationStatus: "UNVERIFIED" as const,
    })),
  });
  await guard(tx);
  await tx.opportunity.createMany({
    data: Array.from({ length: 24 }, (_, i) => ({
      id: "queue-" + String(i).padStart(2, "0"),
      title:
        i === 0
          ? "Review queue_rounds!"
          : i === 21
            ? "Review queue ROUNDS"
            : `${term} ${i}`,
      organizationId: partner,
      type: "EVENT" as const,
      updatedAt,
      status:
        i === 21
          ? ("REJECTED" as const)
          : i === 23
            ? ("DRAFT" as const)
            : ("PENDING_APPROVAL" as const),
      moderationFlags: i === 23 ? ["review"] : [],
    })),
  });
  await guard(tx);
  await tx.opportunity.updateMany({
    where: { id: { in: ["hidden", "placeholder"] } },
    data: { moderationFlags: ["private"] },
  });
  const first = await getModerationPage(1, 1, term);
  const second = await getModerationPage(2, 2, term);
  expect(first.partners).toHaveLength(20);
  expect(first.opportunities).toHaveLength(20);
  expect(second.partners).toHaveLength(4);
  expect(second.opportunities).toHaveLength(4);
  expect(first.total).toBe(24);
  expect(first.partnerTotal).toBe(24);
  expect(
    new Set([...first.partners, ...second.partners].map((row) => row.id)).size,
  ).toBe(24);
  const all = [...first.opportunities, ...second.opportunities];
  expect(new Set(all.map((row) => row.id)).size).toBe(24);
  expect(
    all.filter((r) => r.checks.includes(duplicate)).map((r) => r.id),
  ).toEqual(["queue-00", "queue-21"]);
  expect(first.flaggedCount).toBe(1);
  const selective = await getModerationPage(1, 1, "queue_rounds");
  expect(selective.total).toBe(1);
  expect(selective.opportunities[0].checks).toContain(duplicate);
  expect(selective.pendingCount).toBe(first.pendingCount);
  expect(selective.flaggedCount).toBe(first.flaggedCount);
  expect(selective.partnerCount).toBe(first.partnerCount);
  expect(selective.partnerTotal).toBe(0);
  expect(first.pendingCount).toBe(
    await tx.opportunity.count({
      where: {
        visibility: "PUBLIC_DIRECTORY",
        organization: { isSystemPlaceholder: false },
        status: "PENDING_APPROVAL",
      },
    }),
  );
  const overflow = await getModerationPage(50, 50, term);
  expect(overflow.opportunities).toHaveLength(0);
  expect(overflow.partners).toHaveLength(0);
  expect(overflow.total).toBe(24);
  for (const query of [
    "Private workspace",
    "Placeholder workspace",
    "%",
    "' OR 1=1 --",
  ]) {
    const none = await getModerationPage(1, 1, query);
    expect(none.total).toBe(0);
    expect(none.partnerTotal).toBe(0);
  }
}

async function assertTitleCursors(tx: Prisma.TransactionClient) {
  // Identical titles, a shared 96-character prefix and out-of-order suffixes.
  await guard(tx);
  await tx.opportunity.createMany({
    data: Array.from({ length: 84 }, (_, i) => ({
      organizationId: partner,
      id: "cursor-" + i,
      title: "!".repeat(120) + (i % 2 ? "B" : "A"),
      type: "RESEARCH" as const,
    })),
  });
  const admin = { role: "admin" } as const;
  const first = await getOpportunityChoices(admin);
  const second = await getOpportunityChoices(admin, { page: 2 });
  const third = await getOpportunityChoices(admin, { page: 3 });
  expect(first.byTitle).toBe(true);
  expect(first.items.every((row) => row.id.startsWith("cursor-"))).toBe(true);
  const edge = first.items[19].id;
  expect(
    await getOpportunityChoices(admin, {
      page: 2,
      cursor: { id: edge, direction: "next" },
    }),
  ).toEqual(second);
  expect(
    await getOpportunityChoices(admin, {
      page: 3,
      cursor: { id: second.items[19].id, direction: "next" },
    }),
  ).toEqual(third);
  expect(
    await getOpportunityChoices(admin, {
      page: 2,
      cursor: { id: third.items[0].id, direction: "previous" },
    }),
  ).toEqual(second);
  for (const id of [
    "hidden",
    "placeholder",
    "missing",
    "' OR TRUE --",
    "invalid\0id",
    "a".repeat(513),
  ]) {
    expect(
      await getOpportunityChoices(admin, {
        page: 2,
        cursor: { id, direction: "next" },
      }),
    ).toEqual(second);
  }
  expect(
    await getOpportunityChoices(admin, {
      page: 2,
      query: "reported",
      cursor: { id: edge, direction: "next" },
    }),
  ).toEqual(await getOpportunityChoices(admin, { page: 2, query: "reported" }));
  // An anchor may disappear between requests. Refetch the nominal page.
  await guard(tx);
  await tx.opportunity.delete({ where: { id: edge } });
  expect(
    await getOpportunityChoices(admin, {
      page: 2,
      cursor: { id: edge, direction: "next" },
    }),
  ).toEqual(await getOpportunityChoices(admin, { page: 2 }));
}

async function assertChoices(tx: Prisma.TransactionClient) {
  const clerkUserId = "lab-partner-clerk";
  await guard(tx);
  const account = await tx.user.create({
    data: { clerkUserId, email: "partner@example.invalid", role: "PARTNER" },
    select: { id: true },
  });
  await guard(tx);
  await tx.partnerMember.create({
    data: { organizationId: partner, userId: account.id, isPrimary: true },
  });
  const linked = { role: "partner", userId: account.id } as const;
  const admin = { role: "admin" } as const;
  const first = await getOpportunityChoices(linked, { query: "reported" });
  const next = await getOpportunityChoices(linked, {
    query: "reported",
    page: 2,
    selectedId: first.items[0].id,
  });
  expect(first.hasNext).toBe(true);
  expect(first.byTitle).toBeUndefined();
  expect(first.items).toHaveLength(20);
  expect(next.items).toHaveLength(4);
  expect(next.hasNext).toBe(false);
  expect(next.selected).toEqual(first.items[0]);
  expect(
    await getOpportunityChoices(linked, {
      page: 2,
      cursor: { id: "another", direction: "next" },
    }),
  ).toEqual(await getOpportunityChoices(linked, { page: 2 }));
  expect([...first.items, ...next.items].map((r) => r.id).sort()).toEqual(
    listings.map((r) => r.id).sort(),
  );
  expect(
    (await getOpportunityChoices(linked, { query: "queue_rounds" })).items.map(
      (r) => r.id,
    ),
  ).toEqual(["queue-00"]);
  for (const selectedId of [
    "another",
    "hidden",
    "placeholder",
    "' OR 1=1 --",
  ]) {
    const otherResult = await getOpportunityChoices(linked, {
      selectedId,
      query: "Other host",
    });
    expect(otherResult.selected).toBeNull();
    expect(otherResult.items).toEqual([]);
  }
  const visibleAdmin = await getOpportunityChoices(admin, {
    selectedId: "another",
    query: "Other host",
  });
  expect(visibleAdmin.items.map((item) => item.id)).toEqual(["another"]);
  expect(visibleAdmin.selected?.id).toBe("another");
  for (const id of ["hidden", "placeholder"]) {
    expect(
      (await getOpportunityChoices(admin, { selectedId: id })).selected,
    ).toBeNull();
  }
  expect((await getOpportunityChoices(admin, { query: "%" })).items).toEqual(
    [],
  );
  expect(
    (await getOrganizationChoices(false, { selectedId: placeholder })).selected,
  ).toBeNull();
  expect(
    (await getOrganizationChoices(true, { selectedId: "queue-host-0" }))
      .selected,
  ).toBeNull();
  const firstOrg = await getOrganizationChoices(false, {
    selectedId: "queue-host-0",
    query: "Review queue",
  });
  expect(firstOrg.items).toHaveLength(20);
  expect(firstOrg.hasNext).toBe(true);
  expect(firstOrg.selected?.id).toBe("queue-host-0");
  expect(
    (await getOrganizationChoices(false, { query: "Review queue", page: 2 }))
      .items,
  ).toHaveLength(4);
  expect(
    (await getOrganizationChoices(true, { query: "Review queue" })).items,
  ).toEqual([]);
  // Keep exactly the same predicate across a membership revocation. Both
  // the read and conditional write must stop matching without a cache flush.
  const scope = partnerOpportunityWhere(account.id);
  expect(await tx.opportunity.count({ where: scope })).toBe(48);
  expect(
    await tx.opportunity.count({ where: { ...scope, id: "hidden" } }),
  ).toBe(0);
  const submitted = {
    opportunity: scope,
    opportunityId: "reported-1",
    ...submittedApplicationScope,
  };
  expect(await tx.application.count({ where: submitted })).toBe(1);
  await guard(tx);
  expect(
    (
      await tx.application.updateMany({
        where: submitted,
        data: { nextAction: "Lab note" },
      })
    ).count,
  ).toBe(1);
  await guard(tx);
  await tx.partnerMember.createMany({
    data: Array.from({ length: 24 }, (_, n) => ({
      organizationId: "queue-host-" + n,
      userId: account.id,
    })),
  });
  const overview = await getPartnerOverview(account.id);
  expect(overview.organizationCount).toBe(25);
  expect(overview.primaryOrganization?.id).toBe(partner);
  const rest = await getPartnerMembershipPage(account.id, {
    excludeId: partner,
    page: 2,
  });
  expect(rest.items).toHaveLength(4);
  expect(rest.hasNext).toBe(false);
  const choices = await getPartnerOrganizationChoices(account.id, {
    query: "Review queue",
    selectedId: partner,
  });
  expect(choices.hasNext).toBe(true);
  expect(choices.items).toHaveLength(20);
  expect(choices.selected?.id).toBe(partner);
  expect(
    (await getPartnerOrganizationChoices(account.id, { selectedId: other }))
      .selected,
  ).toBeNull();
  await guard(tx);
  await tx.partnerMember.deleteMany({ where: { userId: account.id } });
  expect(await tx.opportunity.count({ where: scope })).toBe(0);
  expect(await tx.application.count({ where: submitted })).toBe(0);
  await guard(tx);
  expect(
    (
      await tx.application.updateMany({
        where: submitted,
        data: { nextAction: "Invalid" },
      })
    ).count,
  ).toBe(0);
  await guard(tx);
  expect(
    (
      await tx.opportunity.updateMany({
        where: { id: "reported-1", ...scope },
        data: { title: "Invalid" },
      })
    ).count,
  ).toBe(0);
  expect(
    (await getPartnerOrganizationChoices(account.id, { selectedId: partner }))
      .selected,
  ).toBeNull();
  expect(await getPartnerOverview(account.id)).toEqual({
    organizationCount: 0,
    primaryOrganization: null,
  });
  expect(await getPartnerOpportunityVolume(account.id, 1)).toEqual([]);
  expect(await getPartnerAverageReviewDays(account.id)).toBeNull();
  expect(await getPartnerAverageReviewDays("reporter-" + other)).toBe(40);
  const revoked = await getOpportunityChoices(linked, {
    selectedId: first.items[0].id,
  });
  expect(revoked.selected).toBeNull();
  expect(revoked.items).toEqual([]);
}

async function assertListingPages(tx: Prisma.TransactionClient) {
  const scope = {
    visibility: "PUBLIC_DIRECTORY" as const,
    organization: { isSystemPlaceholder: false },
  };
  const [totalCount, draftCount, publishedCount, partnerCount] =
    await Promise.all([
      tx.opportunity.count({ where: scope }),
      tx.opportunity.count({ where: { ...scope, status: "DRAFT" } }),
      tx.opportunity.count({ where: { ...scope, status: "PUBLISHED" } }),
      tx.partnerOrganization.count({ where: { isSystemPlaceholder: false } }),
    ]);
  const page = await getAdminOpportunityPage({ page: 1 });
  expect(page).toMatchObject({
    totalCount,
    draftCount,
    publishedCount,
    partnerCount,
    filteredCount: totalCount,
  });
  expect(page.opportunities).toHaveLength(20);
  const query = "Review queue";
  const first = await getAdminOpportunityPage({ page: 1, query });
  const next = await getAdminOpportunityPage({ page: 2, query });
  expect(first.filteredCount).toBe(24);
  expect(next.opportunities).toHaveLength(4);
  const joined = [...first.opportunities, ...next.opportunities].map(
    (o) => o.id,
  );
  expect(joined).toEqual(
    Array.from({ length: 24 }, (_, i) => "queue-" + String(i).padStart(2, "0")),
  );
  const typed = await getAdminOpportunityPage({
    page: 1,
    query,
    status: "REJECTED",
    type: "EVENT",
  });
  expect(typed.opportunities.map((o) => o.id)).toEqual(["queue-21"]);
  expect(typed.filteredCount).toBe(1);
  const noText = await getAdminOpportunityPage({
    page: 1,
    status: "REJECTED",
    type: "EVENT",
  });
  expect(noText.opportunities.map((o) => o.id)).toEqual(["queue-21"]);
  const hostMatches = await getAdminOpportunityPage({
    page: 2,
    query: partner,
  });
  expect(hostMatches.filteredCount).toBe(48);
  const byLocation = await getAdminOpportunityPage({
    page: 1,
    query: "Austin",
  });
  expect(byLocation.filteredCount).toBe(
    await tx.opportunity.count({
      where: {
        ...scope,
        location: { contains: "Austin", mode: "insensitive" },
      },
    }),
  );
  const literal = await getAdminOpportunityPage({
    page: 1,
    query: "queue_rounds",
  });
  expect(literal.opportunities.map((o) => o.id)).toEqual(["queue-00"]);
  for (const text of [
    "Private workspace",
    "Placeholder workspace",
    "%",
    "' OR 1=1 --",
  ]) {
    const empty = await getAdminOpportunityPage({ page: 1, query: text });
    expect(empty.filteredCount).toBe(0);
    expect(empty.opportunities).toHaveLength(0);
    expect(empty.totalCount).toBe(totalCount);
  }
}

async function assertPartnerSummaries(tx: Prisma.TransactionClient) {
  const before = await getAdminPartnerSummaries([
    partner,
    other,
    placeholder,
    "queue-host-1",
  ]);
  expect(before.get(partner)).toMatchObject({
    opportunityCount: 48,
    applicationCount: 78,
    livePartnerOffer: false,
  });
  expect(before.get(other)).toMatchObject({
    opportunityCount: 1,
    applicationCount: 1,
    livePartnerOffer: false,
  });
  expect(before.has(placeholder)).toBe(false);
  expect(before.get("queue-host-1")).toMatchObject({
    opportunityCount: 0,
    applicationCount: 0,
    livePartnerOffer: false,
    listings: [],
  });
  await guard(tx);
  await tx.opportunity.update({
    where: { id: "reported-24" },
    data: {
      status: "PUBLISHED",
      verificationStatus: "VERIFIED",
      relationshipType: "FP_PARTNER",
      availabilityStatus: "OPENING_SOON",
      deadline: date(-1),
      updatedAt: date(200),
    },
  });
  const summary = (await getAdminPartnerSummaries([partner])).get(partner);
  expect(summary?.livePartnerOffer).toBe(true);
  expect(summary?.listings).toHaveLength(6);
  expect(summary?.listings.map((r) => r.id)).not.toContain("reported-24");
  expect(
    (await getAdminPartnerSummaries([partner], date(-2))).get(partner)
      ?.livePartnerOffer,
  ).toBe(false);
  await guard(tx);
  await tx.user.createMany({
    data: Array.from({ length: 16 }, (_, index) => ({
      id: "pending-user-" + index,
      role: "PARTNER" as const,
      clerkUserId: "pending-clerk-" + index,
      email: "pending-" + index + "@example.invalid",
    })),
  });
  const pages = await Promise.all(
    [1, 2, 3].map((n) => getPendingPartnerLinks(n)),
  );
  expect(pages[0].count).toBe(17);
  expect(pages[0].organizations?.items).toHaveLength(20);
  expect(pages[0].organizations?.hasNext).toBe(true);
  expect(pages.map((p) => p.users.length)).toEqual([8, 8, 1]);
  expect(new Set(pages.flatMap((p) => p.users.map((row) => row.id))).size).toBe(
    17,
  );
  expect((await getPendingPartnerLinks(999)).page).toBe(3);
}

async function assertNestedWrites(tx: Prisma.TransactionClient) {
  const userId = "reporter-" + partner;
  const host = { id: partner, ...partnerOrganizationWhere(userId) };
  const actorScope = partnerOpportunityWhere(userId);
  const listing = {
    organization: { connect: host },
    title: "Scoped edit",
    type: "RESEARCH" as const,
  };
  await guard(tx);
  const created = await tx.opportunity.create({
    data: listing,
    select: { id: true },
  });
  const edit = {
    where: { id: created.id, status: "DRAFT" as const, ...actorScope },
    data: { ...listing, title: "Scoped edit updated" },
    select: { id: true },
  };
  await guard(tx);
  expect(await whenPartnerRecordExists(tx.opportunity.update(edit))).toEqual(
    created,
  );

  const studentProfileId = "profile-1";
  const opportunityId = "reported-1";
  const submission = await tx.application.findFirstOrThrow({
    where: {
      studentProfileId,
      opportunityId,
      opportunity: actorScope,
      status: "ACCEPTED",
    },
    select: { id: true },
  });
  const application = {
    id: submission.id,
    studentProfileId,
    opportunityId,
    ...submittedApplicationScope,
    status: "ACCEPTED" as const,
    opportunity: { ...actorScope, organizationId: partner },
  };
  const hours = {
    hours: 3,
    application: { connect: application },
    opportunity: { connect: { id: opportunityId, ...actorScope } },
    partnerOrganization: { connect: host },
    studentProfile: { connect: { id: studentProfileId } },
    verifiedBy: { connect: { id: userId } },
  };
  await guard(tx);
  const record = await tx.serviceHourRecord.create({
    data: hours,
    select: { id: true },
  });
  const editHours = {
    where: {
      id: record.id,
      application,
      partnerOrganizationId: partner,
      partnerOrganization: partnerOrganizationWhere(userId),
      studentProfileId,
      opportunityId,
    },
    data: { hours: 5, verifiedById: userId },
    select: { id: true },
  };
  await guard(tx);
  expect(
    await whenPartnerRecordExists(tx.serviceHourRecord.update(editHours)),
  ).toEqual(record);

  await guard(tx);
  const interview = await tx.interviewRequest.create({
    data: { applicationId: submission.id, createdById: userId },
  });
  const statusChange = {
    where: {
      id: interview.id,
      application: { ...submittedApplicationScope, opportunity: actorScope },
      status: { notIn: ["CANCELED" as const, "COMPLETED" as const] },
    },
    data: { status: "SCHEDULED" as const },
  };
  await guard(tx);
  expect((await tx.interviewRequest.updateMany(statusChange)).count).toBe(1);

  await guard(tx);
  await tx.partnerMember.deleteMany({ where: { userId } });
  await guard(tx);
  expect((await tx.interviewRequest.updateMany(statusChange)).count).toBe(0);
  await guard(tx);
  expect(await whenPartnerRecordExists(tx.opportunity.update(edit))).toBeNull();
  await guard(tx);
  expect(
    await whenPartnerRecordExists(tx.serviceHourRecord.update(editHours)),
  ).toBeNull();
  await guard(tx);
  expect(
    await whenPartnerRecordExists(tx.serviceHourRecord.create({ data: hours })),
  ).toBeNull();
  await guard(tx);
  expect(
    await whenPartnerRecordExists(tx.opportunity.create({ data: listing })),
  ).toBeNull();
  expect(await tx.serviceHourRecord.count()).toBe(1);
}

test("submission ranking, cohort statistics and organization boundaries", async (context) => {
  if (process.env.PGDATABASE !== "fp_scale_1000") return context.skip();
  await guard(db);
  const before = await db.opportunity.count();
  expect(before).toBe(1000);
  const rollback = new Error("Intentional reporting lab rollback");
  try {
    await db.$transaction(
      async (tx) => {
        fixture.tx = tx;
        const overview = await getAdminOpportunityVolume({ kind: "overview" });
        expect(overview).toHaveLength(10);
        expect(overview.every((row) => row.applications === 0)).toBe(true);
        expect(
          await getAdminOpportunityVolume({ kind: "period", cutoff: null }),
        ).toHaveLength(0);
        await seedReports(tx);
        await assertReports(tx);
        await assertModeration(tx);
        await assertChoices(tx);
        await assertListingPages(tx);
        await assertPartnerSummaries(tx);
        await assertNestedWrites(tx);
        await assertTitleCursors(tx);
        throw rollback;
      },
      { timeout: 60000 },
    );
  } catch (error) {
    if (error !== rollback) throw error;
  } finally {
    fixture.tx = undefined;
  }
  await guard(db);
  expect(await db.opportunity.count()).toBe(before);
  expect(await db.outreachTask.count()).toBe(0);
});
