export const chapters = [
  {
    heading: "Choose an experience",
    label: "Experiences",
    id: "experiences",
    art: "internship",
    topics: [
      "high-school",
      "compare-careers",
      "clinical-experience",
      "hospital-volunteering",
      "shadow-a-doctor",
    ],
  },
  {
    heading: "Find a research team",
    label: "Research",
    id: "research",
    art: "research",
    topics: [
      "first-research",
      "community-college",
      "email-a-professor",
      "research-interview",
      "remote-research",
    ],
  },
  {
    heading: "Apply and compare offers",
    label: "Applications",
    id: "applications",
    art: "mentorship",
    topics: [
      "applications",
      "recommendations",
      "research-resume",
      "deadlines",
      "paid-internships",
      "summer-costs",
    ],
  },
];

export function chapterFor(slug: string) {
  return chapters.find((chapter) => chapter.topics.includes(slug));
}
