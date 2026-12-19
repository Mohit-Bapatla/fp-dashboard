import { siteConfig, seminar } from "@/lib/site-config";
export const directory = "/opportunities";
export const destinations = {
  directory,
  internship: directory + "?type=INTERNSHIP",
  shadowing: directory + "?type=SHADOWING",
  research: directory + "?type=RESEARCH",
  volunteering: directory + "?type=VOLUNTEERING",
  partners: "/partners",
  support: "/support",
  partnerContact: siteConfig.contact.partnerships.href,
  funding: siteConfig.contact.fundraising.href,
  contact: "/contact",
  events: "/events",
  chapters: "/chapters",
  about: "/about",
  impact: "/impact",
  students: "/students",
  faq: "/faq",
  signIn: "/sign-in",
  seminar: "/events/" + seminar.slug,
  ...siteConfig.links,
};
export const generalSupport = siteConfig.contact.generalSupport.href;
export const impactDate = "November 2026";
export const impactSources = [
  {
    value: "3,000+",
    label: "Students served",
  },
  {
    value: "$500K",
    label: "in wage funding",
  },
];
export const milestones = [
  {
    id: "access",
    name: "Access",
    landmark: "Conservatory",
    title: "Student access & leadership",
    caption: "200 verified listings",
    captionDate: "Nov 2026",
    period: impactDate,
    message: [
      "FP listed ",
      "200 verified healthcare opportunities",
      ". Chapter leaders share these resources, organize workshops and plan service activities with classmates.",
    ],
    action: "Browse opportunities",
    href: destinations.directory,
  },
  {
    id: "funding",
    name: "Funding",
    landmark: "Bridge",
    title: "Youth-intern wage funding",
    caption: "$500K in wage funding",
    captionDate: "Nov 2026",
    period: impactDate,
    message: [
      "FP supervised ",
      "~300 youth interns",
      ". The $500K reflects documented or approved wage funding facilitated through partner programs. FP did not raise these funds or pay interns directly.",
    ],
    action: "Support student programs",
    href: destinations.support,
  },
  {
    id: "seminar",
    name: "Seminar",
    landmark: "Pavilion",
    title: "Global Healthcare Seminar",
    caption: seminar.metrics[0].value + " registrations",
    captionDate: seminar.date.replace("September", "Sep"),
    period: "Completed event · " + seminar.date,
    message: [
      "",
      seminar.metrics[0].value + " people registered",
      " for this event. Students heard from healthcare speakers and asked questions about careers in medicine.",
    ],
    action: "View the seminar recap",
    href: destinations.seminar,
  },
  {
    id: "reach",
    name: "Social media",
    landmark: "Lighthouse",
    title: "20K followers",
    caption: "20K followers",
    captionDate: "Combined",
    period: "FP estimate · " + impactDate,
    message: [
      "FP’s estimate of ",
      "20K followers",
      " combines TikTok, LinkedIn and Instagram followers with newsletter subscribers, counted by channel.",
    ],
    action: "Follow FP on LinkedIn",
    href: siteConfig.links.linkedin,
  },
];
export const programs = [
  {
    id: "directory",
    name: "Directory",
    object: "Microscope",
    kind: "External providers",
    title: "Opportunity directory",
    description:
      "Find healthcare research, volunteering and service roles in one place. Check eligibility, then follow each provider’s application process.",
    action: "Browse opportunities",
    href: destinations.directory,
  },
  {
    id: "chapters",
    name: "Chapters",
    object: "Books",
    kind: "FP at your school",
    title: "School chapters",
    description:
      "Meet students who share your interests, exchange resources and plan healthcare workshops and service activities together.",
    action: "Join or start a chapter",
    href: destinations.chapters,
  },
  {
    id: "event",
    name: "Seminar",
    object: "Microphone",
    kind: "Past event · " + seminar.date,
    title: "Global Healthcare Seminar",
    description:
      "Hear how healthcare professionals chose their fields. Revisit student questions and watch the recording of this past event.",
    action: "View recap & recording",
    href: destinations.seminar,
  },
  {
    id: "interns",
    name: "Interns",
    object: "Clipboard",
    kind: "Applications closed",
    title: "Youth internships",
    description:
      "In NYC workforce programs, FP supervised interns who researched opportunities and helped school chapters.",
    action: "Ask about internships",
    href: generalSupport,
  },
];
export const audienceMetrics = seminar.metrics.filter((metric) =>
  ["Registrations", "Peak viewers", "Watch minutes"].includes(metric.label),
);
