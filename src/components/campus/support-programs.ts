import { destinations } from "./content";

// Possible program uses only. No amounts or shares are allocated by this page.
export const supportPrograms = [
  {
    name: "Research",
    title: "Finding a first lab",
    use: "Help students discover research programs and check the requirements before applying.",
    need: "A student searching for a first lab needs to know who accepts beginners. Support could help FP find research opportunities, check the requirements and keep application instructions up to date.",
    question:
      "Which research listings or guides could our organization help maintain?",
    subject: "Research opportunities",
    href: destinations.research,
    action: "Browse research opportunities",
  },
  {
    name: "Chapters",
    title: "A meeting at school",
    use: "Equip a school chapter with resources for peer workshops and service projects.",
    need: "When classmates want to plan a service project, they need materials and a way to get started. Support could help FP prepare workshop guides and resources for chapter leaders.",
    question:
      "What materials would be useful for a chapter workshop or service project?",
    subject: "School chapters",
    href: destinations.chapters,
    action: "See chapter activities",
  },
  {
    name: "Events",
    title: "A conversation with a speaker",
    use: "Help students hear from healthcare professionals and ask questions at an event.",
    need: "A student considering a career in medicine may have questions for a clinician. Support could help FP organize a discussion, reach students and make a recording available afterward.",
    question:
      "What would it take to help FP host a conversation with healthcare professionals?",
    subject: "Healthcare events",
    href: destinations.events,
    action: "Explore events",
  },
] as const;

export const budgetNote =
  "Specific uses depend on the approved budget and any restrictions on the contribution.";
export const possibleUses = [
  "Student programming",
  "Events",
  "Technology",
  "Chapter resources",
  "Opportunity development",
  "Outreach",
  "Participation support when applicable",
  "Program operations",
];
