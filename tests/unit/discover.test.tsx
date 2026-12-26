import { Prisma } from "@/generated/prisma/client";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DiscoverPage from "@/app/dashboard/student/discover/page";
import { toListing } from "@/components/campus/listing";
import {
  ListingDialog,
  OpportunityCard,
} from "@/components/campus/discover/card";
import {
  emptyFilters,
  filterChoices,
  filterListings,
  filterQuery,
  readFilters,
  type Filters,
} from "@/components/campus/discover/filters";
import { decision, Trackpad } from "@/components/campus/discover/gestures";
import { listingHref } from "@/components/campus/discover/navigation";
import { syncSave } from "@/components/campus/discover/saves";
import {
  directoryBackLink,
  directoryReturnParams,
} from "@/lib/student/opportunity-filters";

const server = vi.hoisted(() => ({
  auth: vi.fn(),
  student: vi.fn(),
  query: vi.fn(),
  persist: vi.fn(),
}));
vi.mock("@/lib/student/authorization", () => ({
  assertStudentAccess: server.auth,
}));
vi.mock("@/lib/student/profile", () => ({
  getCurrentStudentProfile: server.student,
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    $queryRaw: server.query,
  },
}));
vi.mock("@/lib/public/directory-facets", () => ({
  getPublicOpportunityFilterOptions: async () => ({
    locations: ["Austin, Texas"],
    specialties: ["Public health"],
    paidStatuses: ["Paid"],
    remoteTypes: ["In person"],
  }),
}));
vi.mock("@/app/dashboard/student/saved/actions", () => ({
  updateDiscoverSave: server.persist,
}));

const now = new Date("2026-12-19T12:00:00Z");
const day = 86_400_000;
const record: Parameters<typeof toListing>[0] = {
  id: "opportunity-1",
  type: "RESEARCH",
  title: "Research & service",
  description: "Study the effects of exercise.",
  shortDescription: "Study the effects of exercise.",
  specialty: "Public health",
  organization: { name: "Research institute" },
  status: "PUBLISHED",
  availabilityStatus: "OPEN",
  relationshipType: "EXTERNAL_PUBLIC",
  applicationMethod: "FP_INTERNAL",
  verificationStatus: "VERIFIED",
  lastVerifiedAt: now,
  officialApplicationUrl: "https://host.example/apply",
  officialSourceUrl: "https://host.example/research",
  applicationInstructions: null,
  opensAt: null,
  endsAt: null,
  deadline: new Date(now.getTime() + 30 * day),
  isRolling: false,
  paidStatus: "Paid",
  location: null,
  remoteType: "In person",
  city: "Austin",
  state: "Texas",
  country: null,
  geographicScope: null,
  eligibilityRequirements: "At least 18 years old.",
  acceptedGradeLevels: ["COLLEGE_1", "COLLEGE_2", "COLLEGE_3", "COLLEGE_4"],
  minimumAge: 18,
  maximumAge: null,
  requiredCertifications: [],
  scheduleRequirements: null,
  minimumGpa: null,
  residencyRequirement: null,
  citizenshipRequirement: null,
  requiredExperience: null,
  parentPermissionRequired: null,
  workAuthorizationRequired: null,
  eligibilityUnknowns: [],
};

const listing = toListing(record, { ageYears: 16, city: "Private city" }, now);

describe("Discover page access", () => {
  const request = {
    searchParams: Promise.resolve({
      type: "RESEARCH",
      card: record.id,
      unexpected: "ignored",
    }),
  };
  beforeEach(() => {
    vi.clearAllMocks();
    server.auth.mockResolvedValue({ userId: "student-account" });
  });

  it("requires student access and a complete profile before reading records", async () => {
    server.auth.mockRejectedValueOnce(new Error("Forbidden"));
    await expect(DiscoverPage(request)).rejects.toThrow("Forbidden");
    expect(server.student).not.toHaveBeenCalled();
    server.student.mockResolvedValue({ studentProfile: null });
    await expect(DiscoverPage(request)).rejects.toMatchObject({
      digest: expect.stringContaining("/dashboard/student/onboarding"),
    });
    expect(server.query).not.toHaveBeenCalled();
  });

  it.each([
    [{}, "/dashboard/student/discover"],
    [
      {
        q: " care & service ",
        type: ["RESEARCH", "EVENT"],
        grade: "COLLEGE_2",
        location: "Austin, Texas",
        card: record.id,
        reviewed: "all",
        unexpected: "ignored",
      },
      "/dashboard/student/discover?q=care+%26+service&type=RESEARCH&grade=COLLEGE_2&location=Austin%2C+Texas&card=opportunity-1",
    ],
    [
      {
        type: "invalid",
        sort: "unknown",
        card: "../other-page",
        reviewed: "no",
        specialty: "x".repeat(241),
        returnTo: "https://other.example",
        redirect_url: "/dashboard/admin",
      },
      "/dashboard/student/discover",
    ],
    [
      { deadline: "rolling", reviewed: "all" },
      "/dashboard/student/discover?deadline=rolling&reviewed=all",
    ],
  ] as const)(
    "returns to the requested deck after onboarding %#",
    async (params, returnTo) => {
      server.student.mockResolvedValue({ studentProfile: null });
      const encoded = new URLSearchParams({ returnTo });
      await expect(
        DiscoverPage({ searchParams: Promise.resolve({ ...params }) }),
      ).rejects.toMatchObject({
        digest: expect.stringContaining(
          `/dashboard/student/onboarding?${encoded};`,
        ),
      });
      expect(server.query).not.toHaveBeenCalled();
    },
  );

  it("limits visible listings and saved state to the signed-in student and forwards the persistence action", async () => {
    server.student.mockResolvedValue({
      studentProfile: {
        id: "private-profile",
        school: "Private school",
        gradeYear: "College freshman",
        city: "Austin",
        state: "Texas",
        country: "United States",
        interestedSpecialties: ["Public health"],
        opportunityTypes: ["RESEARCH"],
        availability: ["Weekends"],
        careerGoals: "Research",
      },
    });
    server.query
      .mockResolvedValueOnce([
        { id: record.id, createdAt: now, publishedAt: now },
      ])
      .mockResolvedValueOnce([
        {
          ...record,
          organization: record.organization.name,
          summary: record.description,
          saved: true,
        },
      ])
      .mockResolvedValueOnce([{ n: 1 }])
      .mockResolvedValueOnce([{ n: 0 }]);
    const page = await DiscoverPage(request);
    expect(server.student).toHaveBeenCalledWith("student-account");
    const [parts, ...bindings] = server.query.mock.calls[1];
    const query = Prisma.sql(parts, ...bindings);
    for (const predicate of [
      `o.status = 'PUBLISHED'`,
      `o.visibility = 'PUBLIC_DIRECTORY'`,
      `o."verificationStatus" = 'VERIFIED'`,
      `org."verificationStatus" = 'VERIFIED'`,
      `NOT org."isSystemPlaceholder"`,
      `'OPEN', 'OPENING_SOON', 'ROLLING'`,
      `o.deadline IS NULL OR o.deadline >=`,
      `s."studentProfileId"=`,
      `s."opportunityId"=o.id`,
      `s."dismissedAt" IS NULL`,
    ]) {
      expect(query.text).toContain(predicate);
    }
    expect(query.values).toContain("private-profile");
    expect(query.values.at(-1)).toBe(17);
    expect(page.props).toMatchObject({
      initial: {
        saved: [record.id],
        rows: [{ id: record.id, description: null }],
        offset: 0,
        total: 1,
      },
      initialQuery: "type=RESEARCH&card=opportunity-1",
      persistAction: server.persist,
    });
    expect(JSON.stringify(page.props)).not.toMatch(
      /private-profile|Private school|student-account|applicationInstructions|host.example|blockingReasons/,
    );
  });
});

describe("Discover listings", () => {
  it("sends the match category but no profile details or matching reasons to the client", () => {
    expect(listing.eligibility).toBe("NOT_ELIGIBLE");
    expect(JSON.stringify(listing)).not.toMatch(
      /Private city|ageYears|blockingReasons|your profile indicates/,
    );
    expect(listing.location).toBe("Austin, Texas");
    expect(listing.summary).toBeNull();
    expect(listing.applicationMethod).toBe("EXTERNAL_PORTAL");
    expect(listing.external).toBe(record.officialApplicationUrl);
  });

  it("renders the host, grade range, age, pay, verified state, deadline and corresponding category art", () => {
    const card = renderToStaticMarkup(<OpportunityCard item={listing} />);
    for (const value of [
      "Research &amp; service",
      "Research institute",
      "Age 18+ · College",
      "Paid",
      "Austin, Texas · In person",
      "FP verified",
      "Jan 18, 2027",
      "/model/guide/research.webp",
    ]) {
      expect(card).toContain(value);
    }
  });

  it("offers only a safe host destination when accepting external applications", () => {
    const convert = (overrides: Partial<typeof record>) =>
      toListing({ ...record, ...overrides }, null, now);
    expect(
      convert({ officialApplicationUrl: "javascript:alert(1)" }),
    ).toMatchObject({
      external: record.officialSourceUrl,
      officialApplication: false,
    });
    expect(
      convert({
        officialApplicationUrl: "http://host.example",
        officialSourceUrl: "https://localhost",
      }).external,
    ).toBeNull();
    expect(convert({ relationshipType: "FP_OWNED" }).external).toBeNull();
    expect(
      convert({ deadline: null, endsAt: new Date(now.getTime() - 2 * day) }),
    ).toMatchObject({ external: null, eligibility: "NOT_ELIGIBLE" });
    expect(convert({ opensAt: new Date(now.getTime() + day) })).toMatchObject({
      accepting: false,
      external: null,
    });
    expect(
      convert({
        availabilityStatus: "OPENING_SOON",
        opensAt: new Date(now.getTime() - day),
      }),
    ).toMatchObject({
      accepting: false,
      external: null,
      opening: { label: "Opening date unconfirmed" },
    });
    expect(
      convert({ deadline: new Date(now.getTime() - 1) }).external,
    ).toBeNull();
  });

  it.each([null, now, new Date(now.getTime() - day)])(
    "keeps pending cards and dialogs in preparation mode for opening time %s",
    (opensAt) => {
      const item = toListing(
        { ...record, availabilityStatus: "OPENING_SOON", opensAt },
        null,
        now,
      );
      const card = renderToStaticMarkup(<OpportunityCard item={item} />);
      const dialog = renderToStaticMarkup(
        <ListingDialog
          item={item}
          href={listingHref(emptyFilters, item.id)}
          applyHref={listingHref(emptyFilters, item.id, "apply")}
          saved={false}
          pending={false}
          failed={false}
          toggle={vi.fn()}
          retry={vi.fn()}
          dismiss={vi.fn()}
        />,
      );
      expect(card).toContain("Opening date unconfirmed");
      expect(dialog).toContain(
        "Check with the host for the next opening date.",
      );
      expect(dialog).toContain("Prepare to apply");
      expect(card + dialog).not.toMatch(
        /opening soon|opened |applications open |host\.example\/apply/i,
      );
    },
  );
});

describe("Discover filters and return links", () => {
  const rows = [
    {
      ...listing,
      id: "rolling",
      deadline: null,
      rolling: true,
      reviewedAt: null,
    },
    listing,
    {
      ...listing,
      id: "next",
      deadline: now.getTime() + day,
      reviewedAt: now.getTime() - day,
      grades: [],
      location: "Dallas",
    },
  ];
  const choices = filterChoices(rows);
  const ids = (filters: Partial<Filters>) =>
    filterListings(rows, { ...emptyFilters, ...filters }, now.getTime()).map(
      (row) => row.id,
    );

  it("combines search and structured filters, including exact inclusive deadline boundaries", () => {
    expect(
      ids({
        q: "  INSTITUTE ",
        grade: "COLLEGE_1",
        type: "RESEARCH",
        remoteType: "In person",
        location: "Austin, Texas",
        specialty: "Public health",
        deadline: "30-days",
        eligibility: "NOT_ELIGIBLE",
        applicationMethod: "EXTERNAL_PORTAL",
        availabilityStatus: "OPEN",
        paidStatus: "Paid",
      }),
    ).toEqual([listing.id]);
    expect(ids({ deadline: "rolling" })).toEqual(["rolling"]);
    expect(ids({ q: "not present" })).toEqual([]);
    expect(ids({ grade: "HS_9" })).toEqual([]);
  });

  it("sorts dates with missing dates at the end and leaves the source order untouched", () => {
    expect(ids({ sort: "deadline" })).toEqual(["next", listing.id, "rolling"]);
    expect(ids({ sort: "recently-verified" })).toEqual([
      listing.id,
      "next",
      "rolling",
    ]);
    expect(ids({})).toEqual(["rolling", listing.id, "next"]);
  });

  it("accepts only offered filter values and retains them and the exact card on a detail visit", () => {
    const filters = readFilters(
      new URLSearchParams(
        "q=+research+%26+service+&sort=unsafe&type=RESEARCH&location=Austin%2C+Texas&paidStatus=unknown&from=/admin",
      ),
      choices,
    );
    expect([...filterQuery(filters)]).toEqual([
      ["q", "research & service"],
      ["type", "RESEARCH"],
      ["location", "Austin, Texas"],
    ]);
    expect(listingHref(filters, "id / 2")).toBe(
      "/dashboard/student/opportunities/id%20%2F%202?q=research+%26+service&type=RESEARCH&location=Austin%2C+Texas&from=discover&card=id+%2F+2",
    );
    expect(
      readFilters(new URLSearchParams("q=" + "a".repeat(160)), choices).q,
    ).toHaveLength(120);
  });

  it("returns from preparation through the listing to the same filtered card", () => {
    const filters = {
      ...emptyFilters,
      q: "research & service",
      type: "RESEARCH",
      sort: "deadline",
    };
    const href = listingHref(filters, listing.id);
    const applyHref = listingHref(filters, listing.id, "apply");
    const modal = renderToStaticMarkup(
      <ListingDialog
        item={{ ...listing, accepting: false, external: null }}
        href={href}
        applyHref={applyHref}
        saved={false}
        pending={false}
        failed={false}
        toggle={vi.fn()}
        retry={vi.fn()}
        dismiss={vi.fn()}
      />,
    );
    expect(modal).toContain("Prepare to apply");
    expect(modal).toContain(`href="${applyHref.replaceAll("&", "&amp;")}"`);
    const application = new URL(applyHref, "https://futurephysicians.org");
    expect(application.pathname).toBe(
      "/dashboard/student/opportunities/opportunity-1/apply",
    );
    const params = directoryReturnParams(
      Object.fromEntries(application.searchParams),
      "student",
    );
    const back = directoryBackLink(
      "student",
      Object.fromEntries(params),
      listing.id,
    );
    expect(back).toEqual({
      label: "Back to Discover",
      href: "/dashboard/student/discover?q=research+%26+service&type=RESEARCH&sort=deadline&card=opportunity-1",
    });
  });
});

describe("Discover gestures", () => {
  it("requires deliberate horizontal movement on both a phone and a desktop", () => {
    expect(decision(-78, 6, 320)).toBe("skip");
    expect(decision(109, 22, 700)).toBe("save");
    expect(decision(78, 6, 700)).toBeNull();
    expect(decision(78, 78, 320)).toBeNull();
    expect(decision(-25, 0, 320)).toBeNull();
  });
  it("never turns an ongoing vertical scroll into a save", () => {
    const pad = new Trackpad();
    expect(pad.push(3, 32, 0, 320)).toBeNull();
    expect(pad.push(100, 0, 100, 320)).toBeNull();
    expect(pad.push(100, 0, 320, 320)?.action).toBe("save");
  });
  it("consumes trackpad inertia once and recognizes renewed, reverse and paused swipes", () => {
    const pad = new Trackpad();
    const actions = [
      40, 45, 40, 32, 22, 18, 12, 10, 7, 5, 3, 2, 6, 12, 30, 40, -30, -50,
    ]
      .map((delta, i) => pad.push(delta, 1, i * 15, 320)?.action)
      .filter(Boolean);
    expect(actions).toEqual(["save", "save", "skip"]);
    expect(pad.push(-80, 0, 750, 320)?.action).toBe("skip");
  });
});

describe("Discover persistence", () => {
  type Queue = Parameters<typeof syncSave>[0];
  it("waits for the save before undoing it and coalesces duplicate requests", async () => {
    const queue: Queue = new Map();
    const first = Promise.withResolvers<boolean>();
    const write = vi
      .fn()
      .mockReturnValueOnce(first.promise)
      .mockResolvedValue(true);
    const confirmed: boolean[] = [];
    const update = (desired: boolean) =>
      syncSave(queue, "a", desired, write, (result) => {
        if (result !== undefined) confirmed.push(result);
      });
    const inflight = update(true);
    await update(true);
    await update(false);
    expect(write.mock.calls).toEqual([["a", true]]);
    first.resolve(true);
    await inflight;
    expect(write.mock.calls).toEqual([
      ["a", true],
      ["a", false],
    ]);
    expect(confirmed).toEqual([true, false]);
    expect(queue.size).toBe(0);
  });
  it("does not remove a pre-existing save when a rejected action has already been undone", async () => {
    const queue: Queue = new Map();
    const refused = Promise.withResolvers<boolean>();
    const write = vi.fn(() => refused.promise);
    const save = syncSave(queue, "a", true, write, vi.fn());
    await syncSave(queue, "a", false, write, vi.fn());
    refused.resolve(false);
    await save;
    expect(write.mock.calls).toEqual([["a", true]]);
    expect(queue.size).toBe(0);
  });
  it("sends the inverse after an interrupted write whose server outcome is unknown", async () => {
    const queue: Queue = new Map();
    const write = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(true);
    await syncSave(queue, "a", true, write, vi.fn());
    expect(queue.get("a")?.uncertain).toBe(true);
    await syncSave(queue, "a", false, write, vi.fn());
    expect(write.mock.calls).toEqual([
      ["a", true],
      ["a", false],
    ]);
    expect(queue.size).toBe(0);
  });
  it("offers retry after a rejected or interrupted write, without presenting a false success", async () => {
    const queue: Queue = new Map();
    const write = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(true);
    const publish = vi.fn();
    for (let i = 0; i < 2; i++) {
      await syncSave(queue, "a", true, write, publish);
      expect(queue.get("a")).toEqual({
        desired: true,
        failed: true,
        ...(i === 1 ? { uncertain: true } : {}),
      });
      expect(publish).not.toHaveBeenCalledWith(true);
    }
    await syncSave(queue, "a", true, write, publish);
    expect(publish).toHaveBeenCalledWith(true);
    expect(queue.size).toBe(0);
  });
});
