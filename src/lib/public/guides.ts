import type { Prisma } from "@/generated/prisma/client";
import type { GradeLevelCode } from "@/generated/prisma/enums";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";

export type Guide = {
  slug: string;
  title: string;
  intro: string;
  tip: string;
  criteria: Prisma.OpportunityWhereInput;
};
const hs: GradeLevelCode[] = ["HS_9", "HS_10", "HS_11", "HS_12"];
export const guides: Guide[] = [
  {
    slug: "high-school-medical-internships",
    title: "Medical internships for high school students",
    intro:
      "Look for a grade match first. Then check whether the host uses your grade today or your grade next fall.",
    tip: "Ask a counselor about transcript turnaround and confirm guardian consent before you make travel plans.",
    criteria: { type: "INTERNSHIP", acceptedGradeLevels: { hasSome: hs } },
  },
  {
    slug: "paid-high-school-research",
    title: "Paid research for high school students",
    intro:
      "These research programs list pay or a stipend and accept at least one high school grade. Compare the funding terms before committing.",
    tip: "Check whether funding is guaranteed to every participant. A stipend might arrive after your first housing or commuting expenses.",
    criteria: {
      type: "RESEARCH",
      paidStatus: { in: ["Paid", "Stipend"] },
      acceptedGradeLevels: { hasSome: hs },
    },
  },
  {
    slug: "summer-hospital-internships",
    title: "Summer hospital internships",
    intro:
      "Compare summer internships at hospitals and medical centers. Look closely at how each host describes patient contact.",
    tip: "Allow time for onboarding. A shift may require training or health clearance before your first day.",
    criteria: {
      type: "INTERNSHIP",
      OR: [
        { title: { contains: "summer", mode: "insensitive" } },
        { scheduleRequirements: { contains: "summer", mode: "insensitive" } },
      ],
      organization: {
        is: {
          OR: ["hospital", "medical center", "health system"].map(
            (contains) => ({ name: { contains, mode: "insensitive" } }),
          ),
        },
      },
    },
  },
  {
    slug: "physician-shadowing",
    title: "Physician and healthcare shadowing",
    intro:
      "Explore observation opportunities across clinical teams. Check the list of participating professions if you need time with a physician.",
    tip: "Some hosts expect you to find a sponsor first. Check observation limits and whether a school can accept the hours.",
    criteria: { type: "SHADOWING" },
  },
  {
    slug: "remote-health-research",
    title: "Remote biomedical and health research",
    intro:
      "Compare research projects listed as remote. Location and work authorization rules can still apply online.",
    tip: "Look for live meeting times, required software and a named mentor. Ask who can review your work between meetings.",
    criteria: { type: "RESEARCH", remoteType: "Remote" },
  },
  {
    slug: "healthcare-scholarships",
    title: "Healthcare scholarships",
    intro:
      "Explore scholarship opportunities for students pursuing health careers. Check which expenses an award covers.",
    tip: "Confirm the enrollment period and school restrictions. Check whether your school needs to nominate you before you apply.",
    criteria: { paidStatus: "Scholarship" },
  },
  {
    slug: "undergraduate-medical-research",
    title: "Medical research for undergraduates",
    intro:
      "Find research open to students in at least one undergraduate year. Check credit requirements and graduation dates before requesting references.",
    tip: "Read the project descriptions and prepare a short explanation of which question interests you and what you hope to learn.",
    criteria: {
      type: "RESEARCH",
      acceptedGradeLevels: {
        hasSome: ["COLLEGE_1", "COLLEGE_2", "COLLEGE_3", "COLLEGE_4"],
      },
    },
  },
  {
    slug: "texas",
    title: "Healthcare opportunities in Texas",
    intro:
      "This guide includes every format listed in Texas, including remote programs. Some hosts limit applications to a school district, county or campus.",
    tip: "Confirm which campus you would attend and whether the host provides housing for out-of-town students.",
    criteria: {
      state: { in: ["TX", "Texas"] },
      country: { in: ["USA", "United States"] },
    },
  },
  {
    slug: "houston",
    title: "Healthcare opportunities in Houston",
    intro:
      "Browse programs listed in Houston across all formats. For in-person work, check the building and arrival time before choosing a shift.",
    tip: "If you plan to commute to the Texas Medical Center, check the walk from the nearest stop or parking garage to your assigned site.",
    criteria: {
      city: { equals: "Houston", mode: "insensitive" },
      state: { in: ["TX", "Texas"] },
    },
  },
];

export const minListings = 3;
export function guideWhere(
  guide: Guide,
  now = new Date(),
): Prisma.OpportunityWhereInput {
  return { AND: [studentDirectoryOpportunityWhere(now), guide.criteria] };
}
