// Run with the guarded socket lab at 1,000 rows. The single test transaction
// exercises real PostgreSQL-generated vectors, revision triggers and readers.
// It always rolls back, and never consults application credentials.
import { resolve } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, expect, test, vi } from "vitest";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";
import {
  savedDirectoryOpportunityWhere,
  studentAccessiblePreparationOpportunityWhere,
  studentAccessibleSubmittableOpportunityWhere,
  studentDirectoryOpportunityWhere,
} from "@/lib/opportunities/student-visibility";
import { evaluateOpportunityEligibility } from "@/lib/matching/opportunity-eligibility";
import {
  getPublicDirectoryCount,
  getPublicOpportunityFilterOptions,
  getPublicOpportunityPage,
  getPublicOpportunity,
  type PublicOpportunityQuery,
} from "@/lib/public/opportunities";
import {
  directoryFromSql,
  directoryWhereSql,
} from "@/lib/public/directory-sql";
import { publicFacetSuggestions } from "@/lib/public/directory-facets";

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

test("directory boundaries, requirements, private exclusions, search, invalidation and rollback", async (context) => {
  if (process.env.PGDATABASE !== "fp_scale_1000") return context.skip();
  await guard(db);
  const before = await db.opportunity.count();
  expect(before).toBe(1000);
  const rollback = new Error("Intentional directory lab rollback");
  try {
    await db.$transaction(
      async (tx) => {
        fixture.tx = tx;
        const baseline = await tx.opportunity.findMany({
          where: studentDirectoryOpportunityWhere(),
          take: 1000,
          select: {
            id: true,
            type: true,
            availabilityStatus: true,
            deadline: true,
            minimumAge: true,
            maximumAge: true,
            city: true,
            state: true,
            country: true,
            acceptedGradeLevels: true,
            geographicScope: true,
            requiredCertifications: true,
            specialty: true,
            scheduleRequirements: true,
            minimumGpa: true,
            residencyRequirement: true,
            citizenshipRequirement: true,
            requiredExperience: true,
            parentPermissionRequired: true,
            workAuthorizationRequired: true,
            eligibilityUnknowns: true,
          },
        });
        expect(await getPublicDirectoryCount()).toBe(baseline.length);
        for (const sort of [
          "newest",
          "recently-verified",
          "deadline",
        ] as const) {
          const orderBy: Prisma.OpportunityOrderByWithRelationInput[] =
            sort === "newest"
              ? [{ publishedAt: "desc" }, { createdAt: "desc" }, { id: "asc" }]
              : [
                  sort === "deadline"
                    ? { deadline: { sort: "asc", nulls: "last" } }
                    : { lastVerifiedAt: { sort: "desc", nulls: "last" } },
                  { publishedAt: "desc" },
                  { id: "asc" },
                ];
          const expected = await tx.opportunity.findMany({
            where: studentDirectoryOpportunityWhere(),
            select: { id: true },
            orderBy,
            take: 1000,
          });
          const actual: string[] = [];
          for (let page = 1; page <= Math.ceil(expected.length / 12); page++) {
            const got = await getPublicOpportunityPage({ page, sort });
            expect(got.totalCount).toBe(expected.length);
            expect(got.opportunities.length).toBeLessThanOrEqual(12);
            actual.push(...got.opportunities.map((row) => row.id));
          }
          expect(actual).toEqual(expected.map((row) => row.id));
        }
        const filters: [
          PublicOpportunityQuery,
          Prisma.OpportunityWhereInput,
        ][] = [
          [
            { type: "RESEARCH", paidStatus: "Paid", grade: "HS_11" },
            {
              type: "RESEARCH",
              paidStatus: "Paid",
              acceptedGradeLevels: { has: "HS_11" },
            },
          ],
          [
            { remoteType: "Remote", availabilityStatus: "OPENING_SOON" },
            { remoteType: "Remote", availabilityStatus: "OPENING_SOON" },
          ],
          [{ specialty: "Cardiology" }, { specialty: "Cardiology" }],
          [
            { deadline: "rolling" },
            { OR: [{ isRolling: true }, { availabilityStatus: "ROLLING" }] },
          ],
          [
            { applicationMethod: "EXTERNAL_PORTAL" },
            {
              OR: [
                { relationshipType: "EXTERNAL_PUBLIC" },
                { applicationMethod: "EXTERNAL_PORTAL" },
              ],
            },
          ],
          [
            { deadline: "30-days" },
            {
              deadline: {
                gte: new Date(),
                lte: new Date(Date.now() + 30 * 86400000),
              },
            },
          ],
        ];
        for (const [query, where] of filters) {
          const count = await tx.opportunity.count({
            where: { AND: [studentDirectoryOpportunityWhere(), where] },
          });
          const got = await getPublicOpportunityPage({
            ...query,
            page: 999999,
          });
          expect(got.totalCount).toBe(count);
          expect(got.page).toBe(Math.max(1, Math.ceil(count / 12)));
          expect(got.opportunities).toHaveLength(
            count ? ((count - 1) % 12) + 1 : 0,
          );
        }
        for (const student of [
          {
            ageYears: 15,
            gradeYear: "HS_10",
            city: "Dallas",
            state: "TX",
            country: "USA",
          },
          {},
          { ageYears: 20, gradeYear: "COLLEGE_2", country: "Canada" },
        ]) {
          for (const category of [
            "NOT_ELIGIBLE",
            "POSSIBLE_MATCH",
            "STRONG_MATCH",
          ] as const) {
            const expected = baseline.filter(
              (opportunity) =>
                evaluateOpportunityEligibility({ student, opportunity })
                  .category === category,
            );
            const result = await getPublicOpportunityPage(
              {},
              { student, category },
            );
            expect(result.totalCount).toBe(expected.length);
            for (const opportunity of result.opportunities) {
              expect(
                evaluateOpportunityEligibility({ student, opportunity })
                  .category,
              ).toBe(category);
            }
          }
        }
        // Positive controls are explicit. The only remote computational
        // research in a small seed can legitimately have expired or closed.
        await guard(tx);
        const controls = [
          {
            id: "lab-paid",
            title: "Summer medical internship",
            type: "INTERNSHIP",
            paidStatus: "Paid",
            state: "TX",
          },
          {
            id: "lab-high-school",
            title: "Neuroscience research",
            type: "RESEARCH",
            acceptedGradeLevels: ["HS_11"],
          },
          {
            id: "lab-remote",
            title: "Computational biology research",
            type: "RESEARCH",
            remoteType: "Remote",
          },
          {
            id: "lab-volunteer",
            city: " North Oaks ",
            state: " MN",
            country: "USA",
            location: "  ",
            paidStatus: "  Volunteer ",
            remoteType: " Other  ",
            specialty: " Clinical observation  ",
            title: "Hospital volunteering",
            type: "VOLUNTEERING",
            minimumAge: 15,
          },
        ] satisfies Omit<Prisma.OpportunityCreateManyInput, "organizationId">[];
        await tx.opportunity.createMany({
          data: controls.map((row) => ({
            ...row,
            organizationId: "host-1",
            status: "PUBLISHED",
            verificationStatus: "VERIFIED",
          })),
        });
        const visibleWithControls = baseline.length + controls.length;
        const structured = {
          location: "North Oaks, MN, USA",
          paidStatus: "Volunteer",
          remoteType: "Other",
          specialty: "Clinical observation",
        };
        expect((await getPublicOpportunityFilterOptions()).locations).toContain(
          structured.location,
        );
        expect(await publicFacetSuggestions("location", "North Oaks")).toEqual([
          structured.location,
        ]);
        expect((await getPublicOpportunityPage(structured)).totalCount).toBe(1);
        const exact =
          await tx.$queryRaw`SELECT o.id ${directoryFromSql} WHERE ${directoryWhereSql({ ...structured, exactLocation: true }, new Date())}`;
        expect(exact).toEqual([{ id: "lab-volunteer" }]);
        const paid = await getPublicOpportunityPage({
          q: "Paid summer medical internships in Texas",
        });
        expect(paid.totalCount).toBeGreaterThan(0);
        expect(
          paid.opportunities.every(
            (item) => item.paidStatus === "Paid" && item.state === "TX",
          ),
        ).toBe(true);
        const highSchool = await getPublicOpportunityPage({
          q: "High school neuroscience research",
        });
        expect(highSchool.totalCount).toBeGreaterThan(0);
        expect(
          highSchool.opportunities.every((item) =>
            item.acceptedGradeLevels.some((g) => g.startsWith("HS_")),
          ),
        ).toBe(true);
        const remote = await getPublicOpportunityPage({
          q: "Remote computational biology research",
        });
        expect(remote.totalCount).toBeGreaterThan(0);
        expect(
          remote.opportunities.every((item) => item.remoteType === "Remote"),
        ).toBe(true);
        const volunteer = await getPublicOpportunityPage({
          q: "Hospital volunteering for 15-year-olds",
        });
        expect(volunteer.totalCount).toBeGreaterThan(0);
        expect(
          volunteer.opportunities.every(
            (item) =>
              (item.minimumAge !== null || item.maximumAge !== null) &&
              (item.minimumAge ?? 0) <= 15 &&
              (item.maximumAge ?? 100) >= 15,
          ),
        ).toBe(true);
        const search = async (q: string) =>
          (await getPublicOpportunityPage({ q, sort: "relevance" })).totalCount;
        expect(await search("neuroscince")).toBe(await search("neuroscience"));
        expect(await search("nurs")).toBeGreaterThan(0);
        expect(await search("Montréal")).toBe(await search("Montreal"));
        expect(await search("Teaching Hospital 1")).toBeGreaterThan(0);
        expect(await search("%_' OR 1=1; --")).toBeLessThan(
          visibleWithControls,
        );
        for (const q of [
          "%",
          "%_' OR ; --",
          "not paid",
          "'; DROP TABLE x;--",
          "x".repeat(10000),
          "nursing\0",
        ]) {
          expect(await search(q)).toBe(0);
        }
        expect(
          (await getPublicOpportunityPage({ q: "paid", paidStatus: "Unpaid" }))
            .totalCount,
        ).toBe(0);
        expect(
          (
            await getPublicOpportunityPage({
              q: "remote",
              remoteType: "Hybrid",
            })
          ).totalCount,
        ).toBe(0);
        await guard(tx);
        await tx.partnerOrganization.create({
          data: {
            id: "lab-high-card-host",
            name: "Synthetic Fluorescence Center",
            verificationStatus: "VERIFIED",
          },
        });
        await guard(tx);
        await tx.opportunity.createMany({
          data: Array.from({ length: 110 }, (_, i) => ({
            id: "lab-high-card-" + i,
            organizationId: "lab-high-card-host",
            title: "Synthetic Radiology Program " + i,
            type: "PROGRAM" as const,
            status: "PUBLISHED" as const,
            verificationStatus: "VERIFIED" as const,
            availabilityStatus: "OPEN" as const,
            location: "Distinct location " + i,
            specialty: "Distinct specialty " + i,
            officialApplicationUrl: "javascript:void(0)",
            description: "A".repeat(1200),
            deadline: i === 109 ? new Date(Date.now() - 1000) : null,
          })),
        });
        expect(await getPublicDirectoryCount()).toBe(visibleWithControls + 109);
        expect(await search("Fluorescence Radiology")).toBe(109);
        const options = await getPublicOpportunityFilterOptions();
        expect(options.locations).toHaveLength(64);
        expect(options.specialties).toHaveLength(64);
        expect(options.searchable).toEqual(
          expect.arrayContaining(["location", "specialty"]),
        );
        expect(
          await publicFacetSuggestions("location", "Distinct"),
        ).toHaveLength(24);
        expect(
          await publicFacetSuggestions("specialty", "Distinct specialty 108"),
        ).toEqual(["Distinct specialty 108"]);
        expect(await publicFacetSuggestions("location", "109")).toEqual([]);
        const listing = (
          await getPublicOpportunityPage({ location: "Distinct location 108" })
        ).opportunities[0];
        expect(listing.description).toHaveLength(420);
        expect(listing.officialApplicationUrl).toBeNull();
        expect(
          (await getPublicOpportunity(listing.id))?.description,
        ).toHaveLength(1200);
        await guard(tx);
        await tx.partnerOrganization.update({
          where: { id: "lab-high-card-host" },
          data: { name: "Synthetic Physiology Center" },
        });
        expect(await search("Fluorescence Radiology")).toBe(0);
        expect(await search("Physiology Radiology")).toBe(109);
        // A host can list dates with no official cutoff. Public readers and
        // action guards must agree, without erasing a student's saved history.
        const eventId = "lab-high-card-107";
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);
        await guard(tx);
        await tx.opportunity.update({
          where: { id: eventId },
          data: { endsAt: today },
        });
        expect(await getPublicDirectoryCount()).toBe(visibleWithControls + 109);
        expect(await getPublicOpportunity(eventId)).toBeTruthy();
        await guard(tx);
        await tx.opportunity.update({
          where: { id: eventId },
          data: { endsAt: new Date(today.getTime() - 1) },
        });
        expect(await getPublicDirectoryCount()).toBe(visibleWithControls + 108);
        expect(await getPublicOpportunity(eventId)).toBeNull();
        expect(await search("Physiology Radiology")).toBe(108);
        expect(
          await publicFacetSuggestions("location", "Distinct location 107"),
        ).toEqual([]);
        for (const where of [
          studentDirectoryOpportunityWhere(),
          studentAccessiblePreparationOpportunityWhere(
            eventId,
            "synthetic-owner",
          ),
          studentAccessibleSubmittableOpportunityWhere(
            eventId,
            "synthetic-owner",
          ),
        ]) {
          expect(
            await tx.opportunity.count({ where: { ...where, id: eventId } }),
          ).toBe(0);
        }
        expect(
          await tx.opportunity.count({
            where: { ...savedDirectoryOpportunityWhere(), id: eventId },
          }),
        ).toBe(1);

        await guard(tx);
        await tx.partnerOrganization.update({
          where: { id: "lab-high-card-host" },
          data: { isSystemPlaceholder: true },
        });
        expect(await getPublicDirectoryCount()).toBe(visibleWithControls);
        expect(await search("Physiology Radiology")).toBe(0);
        expect(await getPublicOpportunity(listing.id)).toBeNull();
        expect(await publicFacetSuggestions("location", "Distinct")).toEqual(
          [],
        );
        throw rollback;
      },
      { timeout: 60000 },
    );
  } catch (error) {
    if (error !== rollback) throw error;
  } finally {
    fixture.tx = undefined;
  }
  expect(await db.opportunity.count()).toBe(before);
  expect(
    await db.partnerOrganization.findUnique({
      where: { id: "lab-high-card-host" },
    }),
  ).toBeNull();
});
