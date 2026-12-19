export const questionGroups = [
  {
    id: "student-accounts",
    title: "Student accounts",
    items: [
      {
        id: "student-profile-eligibility",
        question: "Who can create a student profile?",
        answer:
          "People age 13 or older who are interested in exploring a healthcare career or gaining healthcare experience can create a student profile.",
      },
      {
        id: "student-dashboard-free",
        question: "Is Future Physicians free for students?",
        answer:
          "Yes. Creating a student profile and using the FP Dashboard is free.",
      },
      {
        id: "student-profile-information",
        question: "What information goes in my profile?",
        answer:
          "Your profile can include education level, location, interests, experience, availability, preferences, and reusable application materials. You control the information you submit.",
      },
      {
        id: "student-profile-creation",
        question: "How do I create a student profile?",
        answer:
          "Create a free account, then complete the student onboarding steps in the FP Dashboard. You can add or update your education level, interests, experience, location, availability, preferences, and reusable application materials there.",
      },
    ],
  },
  {
    id: "opportunities",
    title: "Opportunities",
    items: [
      {
        id: "opportunity-verification",
        question: "How are opportunities verified?",
        answer:
          "FP reviews the source, deadline, eligibility, application path, and publication status before an opportunity appears in the student directory. Details can change, so students should also review the linked official source.",
      },
      {
        id: "recommendation-eligibility",
        question: "Does a recommendation mean I am eligible?",
        answer:
          "No. Recommendations use the information available in your profile and the listing, but they do not guarantee eligibility. Always review every published requirement before applying.",
      },
      {
        id: "closed-opportunity",
        question: "What happens when an opportunity closes?",
        answer:
          "Closed or expired opportunities stop accepting new applications. Existing application records remain available in the dashboard, and saved listings may offer reopening alerts when supported.",
      },
    ],
  },
  {
    id: "applications",
    title: "Applications",
    items: [
      {
        id: "fp-managed-application",
        question: "What is an FP-managed application?",
        answer:
          "An FP-managed application is prepared or submitted through the FP Dashboard. Other listings send you to an official partner portal or use an introduction or interest process.",
      },
      {
        id: "external-application-tracking",
        question: "Can I track an external application?",
        answer:
          "Yes. The dashboard can keep deadlines, notes, status, and next steps together even when the final submission happens on an external website.",
      },
      {
        id: "application-process",
        question: "How do applications work?",
        answer:
          "Some applications are managed through the FP Dashboard, while others redirect to an organization’s official application path. In either case, you can use the dashboard to keep deadlines, progress, and next steps organized.",
      },
      {
        id: "placement-guarantee",
        question: "Does Future Physicians guarantee a placement?",
        answer:
          "No. Future Physicians helps students find relevant opportunities and stay organized throughout the application process, but each host organization makes its own acceptance and placement decisions.",
      },
      {
        id: "application-waitlist",
        question: "What does waitlisted mean?",
        answer:
          "Waitlisted means your application is still active, but a place is not currently confirmed. The organization or FP team will update the record when the status changes.",
      },
    ],
  },
  {
    id: "partners",
    title: "Partners",
    items: [
      {
        id: "partner-inquiry",
        question: "How can an organization work with Future Physicians?",
        answer:
          "Hospitals, clinics, universities, research programs, schools, and community organizations can contact outreach@futurephysicians.org. FP reviews the organization and proposed collaboration before approving access or publishing an opportunity.",
      },
      {
        id: "organization-verification",
        question: "How does FP verify organizations?",
        answer:
          "FP reviews organization and source information before publishing a listing. Verification records that review; it is not an endorsement, a guarantee of program quality, or a promise of a student outcome.",
      },
      {
        id: "partner-data-access",
        question: "What student data can partners see?",
        answer:
          "Partners can access only the applicant or student information authorized for their opportunity and workflow. They do not receive unrestricted access to the student directory.",
      },
    ],
  },
  {
    id: "chapters-events",
    title: "Chapters and events",
    items: [
      {
        id: "chapter-application",
        question: "Can my school start a chapter?",
        answer:
          "Students can apply to start or join a chapter. Approval is not automatic, and chapters are responsible for active leadership, accurate communication, and coordination with the national organization.",
      },
      {
        id: "chapter-funding",
        question: "Does every chapter receive funding?",
        answer:
          "No. Chapter approval does not guarantee funding, exclusive opportunities, hospital access, or participation in every national program.",
      },
      {
        id: "event-recordings",
        question: "Where are event recordings available?",
        answer:
          "Completed events with approved recordings are listed on the Events page. Upcoming events show registration details only while registration is active.",
      },
      {
        id: "upcoming-events",
        question: "Where can I find upcoming events?",
        answer:
          "Confirmed upcoming programs and registration details appear on the Events page after they are published. If no upcoming event is listed, you can subscribe to the Future Physicians newsletter for new program announcements.",
      },
    ],
  },
  {
    id: "privacy-support",
    title: "Privacy and support",
    items: [
      {
        id: "profile-visibility",
        question: "Who can see my profile?",
        answer:
          "Your profile is not a public page. Access is limited by role and application context, and partners may see only information authorized for the opportunities they manage.",
      },
      {
        id: "incorrect-information",
        question: "How do I report incorrect information?",
        answer:
          "Signed-in students can report a broken link, incorrect deadline, eligibility issue, or closed program from the opportunity workspace. You can also email support@futurephysicians.org.",
      },
      {
        id: "support-contact",
        question: "How do I contact support?",
        answer:
          "Email support@futurephysicians.org for account, application, opportunity, or general questions, or use the Contact page to find the partnerships and fundraising addresses. Do not include sensitive profile or document details in an initial email.",
      },
    ],
  },
];
export const questions = questionGroups.flatMap((group) => group.items);
const questionsById = new Map(
  questions.map((question) => [question.id, question]),
);
const notes = {
  "student-profile-eligibility": [
    "Profile",
    "bag",
    "Anyone age 13 or older interested in exploring a healthcare career or gaining experience can create a free student profile.",
  ],
  "recommendation-eligibility": [
    "Eligibility",
    "scope",
    "A recommendation is a starting point. Compare the host’s age, location and experience requirements with your own before you apply.",
  ],
  "application-process": [
    "Applying",
    "experience/guide",
    "Some programs take applications in the FP Dashboard. Others use a provider site or email. Follow the listing instructions and track your next step in your dashboard.",
  ],
  "partner-inquiry": [
    "Outreach",
    "experience/letter",
    "Send your program idea to our outreach team. We review your organization and the proposal before approving access or publishing a listing.",
  ],
  "organization-verification": [
    "Review",
    "hospital",
    "FP checks the organization and its source information before publication. Verification records this review. It doesn’t endorse a program or guarantee quality or results.",
  ],
  "partner-data-access": [
    "Privacy",
    "experience/kit",
    "Access is limited to information authorized for your own opportunity and workflow. Student profiles stay private and partners have no unrestricted directory access.",
  ],
} as const;

function pickQuestions(ids: (keyof typeof notes)[]) {
  return ids.map((id) => {
    const question = questionsById.get(id);
    if (!question) throw new Error(`Unknown FAQ id: ${id}`);
    const [label, art, summary] = notes[id];
    return { ...question, label, art, summary };
  });
}

export const studentQuestions = pickQuestions([
  "student-profile-eligibility",
  "recommendation-eligibility",
  "application-process",
]);
export const partnerQuestions = pickQuestions([
  "partner-inquiry",
  "organization-verification",
  "partner-data-access",
]);
