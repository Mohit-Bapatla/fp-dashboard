interface Guide {
  slug: string;
  title: string;
  description: string;
  collection: string;
  related: string[];
  sources: Array<{ title: string; url: string }>;
  sections: Array<{
    heading: string;
    text: string;
    example?: { original: string; revision: string };
  }>;
  status: "draft" | "review" | "published";
  published?: string;
  reviewed: string;
}

const articles: Omit<Guide, "published" | "reviewed" | "status">[] = [
  {
    slug: "high-school",
    title: "How to get healthcare experience in high school",
    description:
      "Start with a question about the work. Match it to a visit, a service role or a project you can complete during the school year.",
    collection: "high-school",
    related: ["hospital-volunteering", "shadow-a-doctor"],
    sources: [
      {
        title: "AAMC · Five ways to gain experience without shadowing",
        url: "https://students-residents.aamc.org/aspiring-docs-fact-sheets-get-experience/five-ways-gain-experience-without-shadowing",
      },
      {
        title: "Children’s Healthcare of Atlanta · Teen volunteering",
        url: "https://www.choa.org/donors-and-volunteers/volunteer/teen-volunteers",
      },
    ],
    sections: [
      {
        heading: "What would you like to learn?",
        text: "To see how a team works together, try a department tour or an approved observation session. To build a habit of helping people, consider a weekly service shift. If you like solving problems with numbers, explore a supervised research project or a public data exercise.",
      },
      {
        heading: "Check the cutoff before starting an essay",
        text: "Write down your grade today, your grade next fall and your age at the start of the program. Read the eligibility rules for all three. A host can require a particular grade at application and a minimum age by orientation. If the date is unclear, ask a coordinator or school counselor to confirm it.",
      },
      {
        heading: "Make a two-week plan",
        text: "Choose one opportunity whose schedule fits your classes and one alternative closer to home. Confirm who can get you there and back. In the second week, check for consent forms and ask a teacher whether they can help with a reference.",
      },
      {
        heading: "A useful first question",
        text: "“I’m a sophomore interested in how a hospital team coordinates care. Which activities can students in my grade join this term, and when do you check age eligibility?”",
      },
    ],
  },
  {
    slug: "shadow-a-doctor",
    title: "How to ask a physician about shadowing",
    description:
      "Prepare a specific observation request and understand what to do before, during and after a visit.",
    collection: "shadowing",
    related: ["clinical-experience", "high-school"],
    sources: [
      {
        title: "AAMC · Shadowing a doctor",
        url: "https://students-residents.aamc.org/aspiring-docs-fact-sheets-get-experience/shadowing-doctor",
      },
      {
        title: "AAMC · Five ways to gain experience without shadowing",
        url: "https://students-residents.aamc.org/aspiring-docs-fact-sheets-get-experience/five-ways-gain-experience-without-shadowing",
      },
    ],
    sections: [
      {
        heading: "Find the right point of contact",
        text: "Check for an observer program on the hospital’s own website. Some systems arrange placements centrally. If the form requires a physician sponsor, ask your school advisor about clinicians who accept observers. Follow the site’s instructions before contacting a department.",
      },
      {
        heading: "Keep the request small",
        text: "Name your school level, the part of the work you want to understand and a short range of dates. Ask about the formal process instead of asking for access to a particular patient or procedure. Use the institution’s designated channel.",
      },
      {
        heading: "An example you can adapt",
        text: "“I’m an undergraduate exploring primary care. I’d like to understand how clinicians coordinate with other professionals during a clinic day. Does your office accept student observers during spring break? I’m happy to follow the hospital’s visitor process.”",
      },
      {
        heading: "Protect privacy throughout the visit",
        text: "Confirm clearance, dress and check-in instructions before arriving. Stay with your supervisor, step out when asked and save questions for a break. Keep phones away and leave patient details out of notes, thank-you messages and future essays.",
      },
    ],
  },
  {
    slug: "email-a-professor",
    title: "How to email a professor about research",
    description:
      "Turn one paper and one relevant skill into a brief, specific request for a conversation with a research team.",
    collection: "research",
    related: ["first-research", "research-resume"],
    sources: [
      {
        title: "MIT UROP · Approaching faculty",
        url: "https://urop.mit.edu/students/resources/approaching-faculty/",
      },
      {
        title: "MIT UROP · Self-assessment",
        url: "https://urop.mit.edu/students/resources/self-assessment/",
      },
    ],
    sections: [
      {
        heading: "Read with a purpose",
        text: "Look for a lab page and one recent project. Identify what the researchers measured, what they compared and one detail you want to understand. If a lab posts an application process, use it first. A personal note rarely replaces a required form.",
      },
      {
        heading: "Show what you could contribute",
        text: "Pick one task that fits the project. A careful spreadsheet cleanup, a literature search or a class presentation can demonstrate useful habits. State what you did and who checked the work. Avoid describing a class exercise as professional research.",
      },
      {
        heading: "Sample email",
        text: "“I read your group’s summary of how bus schedules affect appointment attendance. How do you compare routes with different service hours?\n\nIn my statistics class I cleaned transit records and documented missing values. I can commit six hours per week next semester.\n\nCould we discuss whether a student could help with a related project?”",
      },
      {
        heading: "After sending",
        text: "Track the message date and any response instructions. If the lab allows follow-ups, send one brief note after a reasonable interval. If the team has no openings, thank them and direct your next request to a different project you’ve actually read about.",
      },
    ],
  },
  {
    slug: "hospital-volunteering",
    title: "How to find a hospital volunteer position",
    description:
      "Compare roles, shifts, required training and travel before committing to a volunteer program.",
    collection: "volunteering",
    related: ["clinical-experience", "deadlines"],
    sources: [
      {
        title: "Children’s Healthcare of Atlanta · Teen volunteering",
        url: "https://www.choa.org/donors-and-volunteers/volunteer/teen-volunteers",
      },
      {
        title: "Texas Health · Junior volunteers",
        url: "https://www.texashealth.org/Volunteer/Junior-Volunteer",
      },
      {
        title: "Nationwide Children’s Hospital · Teen volunteering",
        url: "https://www.nationwidechildrens.org/giving/get-involved/volunteering/teen-volunteers",
      },
    ],
    sections: [
      {
        heading: "Search by campus",
        text: "Look for a hospital’s volunteer services page and select the facility where you would actually serve. If the network lists separate junior, college and adult programs, read the age cutoff for the session you want. Save the correct form and the coordinator’s instructions.",
      },
      {
        heading: "Choose a role you can explain",
        text: "A welcome desk, a supply room and a family activity center have different responsibilities. Ask what you would do on a routine shift, who handles questions and which tasks are restricted. A volunteer placement does not automatically include physician observation.",
      },
      {
        heading: "Test the full schedule",
        text: "A two-hour shift with 30 minutes of travel each way occupies three hours. Across twelve weeks that’s 36 hours before orientation. Mark exams, travel and school commitments on that calendar. Ask how the program handles a missed shift.",
      },
      {
        heading: "Before accepting",
        text: "Confirm orientation dates, minimum service, any costs and how the site documents hours. Use the hospital’s official onboarding process for required records. Avoid sending personal documents to an unverified address.",
      },
    ],
  },
  {
    slug: "first-research",
    title: "Finding your first research project without lab experience",
    description:
      "Identify an entry-level task, demonstrate a useful habit and ask how the team supports beginners.",
    collection: "research",
    related: ["email-a-professor", "research-interview"],
    sources: [
      {
        title: "MIT UROP · Approaching faculty",
        url: "https://urop.mit.edu/students/resources/approaching-faculty/",
      },
      {
        title: "MIT UROP · Self-assessment",
        url: "https://urop.mit.edu/students/resources/self-assessment/",
      },
    ],
    sections: [
      {
        heading: "Start with the question",
        text: "Choose a practical problem, such as how long it takes a neighborhood to reach a clinic. Look for groups studying transit, scheduling or access. A useful project may sit in public health, engineering or economics as well as medicine.",
      },
      {
        heading: "Make a small work sample",
        text: "Use published bus schedules or another openly licensed source. Compare travel times on two routes and describe how you handled transfers. Save a table, a short explanation and one limitation. Avoid collecting patient data or identifying individuals.",
      },
      {
        heading: "Look for signs of supervision",
        text: "Read the role description for training, named supervisors and feedback. Ask what a new student typically does in week one and how mistakes are caught. If a position requires techniques you haven’t learned, ask about a preparatory workshop or a later cohort.",
      },
      {
        heading: "Bring a learning goal",
        text: "“I can organize a spreadsheet and explain my choices. I’d like to learn how the team checks whether a result changes when a measurement is missing.” This gives a mentor a concrete starting point.",
      },
    ],
  },
  {
    slug: "applications",
    title: "How to apply for healthcare internships",
    description:
      "Build an application around the host’s actual requirements, with evidence for each skill and a final submission check.",
    collection: "internships",
    related: ["research-resume", "recommendations"],
    sources: [
      {
        title: "Houston Methodist · Summer internship programs",
        url: "https://www.houstonmethodist.org/academic-institute/education/research/summer-internship-program/",
      },
      {
        title: "AAMC · Planning for summer",
        url: "https://students-residents.aamc.org/applying-medical-school/plan-make-most-your-summer-now",
      },
    ],
    sections: [
      {
        heading: "Separate requirements from preferences",
        text: "Copy each eligibility rule into a checklist. Record what demonstrates it, who supplies that evidence and when it is due. Resolve a required course or residency question before writing the essay. For preferred experience, explain a related skill honestly.",
      },
      {
        heading: "Build a short evidence map",
        text: "If the posting mentions teamwork, choose a real example of coordinating with a partner. For attention to detail, describe how you checked a calculation or caught an inconsistency. Give each example a task, an action you took and a result.",
      },
      {
        heading: "Answer the prompt directly",
        text: "Open with the specific assignment you want to learn. Connect it to an example from your map and finish with a question you hope to investigate. A host should be able to tell why you chose this particular internship.",
      },
      {
        heading: "Check the submission",
        text: "Open each uploaded file and read the preview. Check names, dates, word limits and whether a separate recommendation is outstanding. Save the confirmation number privately and note when the portal expects to update your status.",
      },
    ],
  },
  {
    slug: "research-resume",
    title: "Writing a first research résumé",
    description:
      "Describe coursework and projects with enough detail for a mentor to judge what you can already do.",
    collection: "research",
    related: ["email-a-professor", "applications"],
    sources: [
      {
        title: "Harvard Career Services · Create a strong résumé",
        url: "https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/",
      },
      {
        title: "MIT UROP · Approaching faculty",
        url: "https://urop.mit.edu/students/resources/approaching-faculty/",
      },
    ],
    sections: [
      {
        heading: "Put relevant work near the top",
        text: "Lead with your school, expected graduation and relevant coursework. Add projects before unrelated work if the projects show stronger evidence of the requested skills. Use a short skills section for tools you can explain in an interview.",
      },
      {
        heading: "Replace labels with actions",
        text: "A skill label is hard to evaluate. Show the reader what you did. Use your own tasks and numbers you can support.",
        example: {
          original: "Good at data",
          revision:
            "Compared three bus routes in a spreadsheet, flagged missing weekend times and presented the limits of the comparison to my class.",
        },
      },
      {
        heading: "Show the level of independence",
        text: "Distinguish a guided exercise from work you designed. Name collaborators where appropriate and specify your contribution. Describe the result even if the project uncovered a limitation rather than an answer.",
      },
      {
        heading: "Do a final privacy check",
        text: "Remove student ID numbers, home address, photographs of records and personal details about anyone you helped. Export in the format the host requests. Reopen the file on a phone to catch tiny type, cut-off lines or missing symbols.",
      },
    ],
  },
  {
    slug: "clinical-experience",
    title: "Clinical experience, volunteering and shadowing compared",
    description:
      "Use the actual tasks and supervision to tell observation, service and direct interaction apart.",
    collection: "volunteering",
    related: ["shadow-a-doctor", "hospital-volunteering"],
    sources: [
      {
        title: "AAMC · Five ways to gain experience without shadowing",
        url: "https://students-residents.aamc.org/aspiring-docs-fact-sheets-get-experience/five-ways-gain-experience-without-shadowing",
      },
      {
        title: "AAMC · Shadowing a doctor",
        url: "https://students-residents.aamc.org/aspiring-docs-fact-sheets-get-experience/shadowing-doctor",
      },
    ],
    sections: [
      {
        heading: "Observation follows someone else’s work",
        text: "A student shadowing a physician might observe how the physician prepares for an appointment and communicates with colleagues. The learning comes from watching and asking appropriate questions. Observation alone does not authorize care.",
      },
      {
        heading: "Service depends on the assignment",
        text: "Two hospital volunteers can have very different days. One might prepare supply kits away from patient areas. Another might welcome visitors in a waiting room. Both provide useful service, even though the amount of patient interaction differs.",
      },
      {
        heading: "Ask for the task description",
        text: "Before choosing a position, ask what you will actually do, who supervises each task and whether formal training is required. If you need experience for a particular academic program, send the description to that program for guidance on how it classifies the work.",
      },
      {
        heading: "Keep an accurate record",
        text: "Track the date, time and general nature of each activity separately. Reflect on communication, teamwork and boundaries. Never include patient details. If you observed for part of a service shift, avoid counting the same time twice.",
      },
    ],
  },
  {
    slug: "summer-costs",
    title: "How to compare the cost of summer programs",
    description:
      "Check the actual cost of attendance even when a program advertises free tuition or a scholarship.",
    collection: "scholarships",
    related: ["paid-internships", "deadlines"],
    sources: [
      {
        title: "FTC · Avoiding scholarship and financial aid scams",
        url: "https://consumer.ftc.gov/articles/how-avoid-scholarship-and-financial-aid-scams",
      },
      {
        title: "AAMC · Planning for summer",
        url: "https://students-residents.aamc.org/applying-medical-school/plan-make-most-your-summer-now",
      },
    ],
    sections: [
      {
        heading: "Build a full budget",
        text: "List tuition, registration, housing, meals, travel, local transportation, supplies and any required screening costs. Use “unknown” for a line you can’t verify. A tuition waiver covers only a portion of the budget unless the terms say more.",
      },
      {
        heading: "Check what is due first",
        text: "Suppose a program waives tuition but requires a $150 housing deposit and $60 of travel before arrival. You need $210 available upfront even if both expenses are reimbursed later. Ask how long reimbursement takes and what receipts are required.",
      },
      {
        heading: "Read award conditions",
        text: "Check whether aid requires a separate application, a particular school or a commitment after the program. Ask what happens if a placement changes or you withdraw. Do not subtract a competitive award from your budget until you have a confirmed amount.",
      },
      {
        heading: "Verify the offer",
        text: "Open the sponsor’s official site independently and compare the award terms. Pressure to pay for guaranteed aid is a warning sign. Pause and consult a school counselor or financial aid office before sharing payment details.",
      },
    ],
  },
  {
    slug: "paid-internships",
    title: "How to compare paid internships and stipends",
    description:
      "Work through hours, payment schedules and travel costs before choosing between two offers.",
    collection: "paid-internships",
    related: ["summer-costs", "applications"],
    sources: [
      {
        title: "Houston Methodist · Summer internship programs",
        url: "https://www.houstonmethodist.org/academic-institute/education/research/summer-internship-program/",
      },
      {
        title: "FTC · Avoiding scams during a college job search",
        url: "https://consumer.ftc.gov/consumer-alerts/2025/05/college-students-avoid-scammers-while-you-job-hunt",
      },
    ],
    sections: [
      {
        heading: "Identify the payment structure",
        text: "Find the exact words the host uses. Hourly pay depends on compensated time. A fixed stipend may cover several weeks regardless of hours. Travel support, housing and academic credit are separate benefits. If a listing omits compensation, ask before planning around it.",
      },
      {
        heading: "Compare on the same calendar",
        text: "For example, $15 an hour for 20 hours per week across eight weeks comes to $2,400 before deductions. A $2,400 stipend spread over ten weeks represents $240 per week. These examples describe different time commitments even when totals match.",
      },
      {
        heading: "Write down the payment dates",
        text: "Ask whether required training is paid, what expenses you must cover first and when to expect the first payment. Compare travel and housing estimates alongside the gross amounts. If terms conflict, request clarification through an official program contact.",
      },
      {
        heading: "Check the employer",
        text: "Verify the role independently on the host’s site. Stop if someone sends a check and asks you to buy supplies or send money onward. Ask a trusted school office for help confirming the posting.",
      },
    ],
  },
  {
    slug: "research-interview",
    title: "Preparing for a student research interview",
    description:
      "Practice explaining a project, handling an unexpected result and asking how a mentor will support you.",
    collection: "research",
    related: ["first-research", "email-a-professor"],
    sources: [
      {
        title: "Harvard Career Services · Interviewing",
        url: "https://careerservices.fas.harvard.edu/resources/interviewing/",
      },
      {
        title: "MIT UROP · Working with mentors",
        url: "https://urop.mit.edu/students/resources/working-with-mentors/",
      },
    ],
    sections: [
      {
        heading: "Prepare a one-minute project story",
        text: "Use a class assignment if you have no lab experience. Start with the question, describe one decision you made and explain the outcome. Add a limitation you would address in a second attempt. Keep the story understandable to someone outside the course.",
      },
      {
        heading: "Practice explaining uncertainty",
        text: "Imagine two tables disagree about the same result. Explain how you would check dates, units and source versions, preserve the originals and ask for guidance if the discrepancy remains. The point is to show your reasoning without pretending you know the answer.",
      },
      {
        heading: "Ask what feedback looks like",
        text: "Find out who checks a new student’s work, how often the team meets and whether prior projects can illustrate the expected scope. Ask what progress would look like after four weeks. Share your real availability before agreeing to a schedule.",
      },
      {
        heading: "After the conversation",
        text: "Write down the proposed task, meeting cadence and next step. In a thank-you note, mention one aspect of the discussion that clarified your interest. Confirm any follow-up material and the date you will provide it.",
      },
    ],
  },
  {
    slug: "community-college",
    title: "Finding research as a community college student",
    description:
      "Check enrollment rules, transfer dates and mentor access across community colleges and partner institutions.",
    collection: "college-research",
    related: ["email-a-professor", "recommendations"],
    sources: [
      {
        title:
          "US Department of Energy · Community College Internships eligibility",
        url: "https://science.osti.gov/wdts/cci/Eligibility",
      },
      {
        title: "US Department of Energy · Community College Internships",
        url: "https://science.osti.gov/wdts/cci",
      },
    ],
    sections: [
      {
        heading: "Start with two routes",
        text: "Ask a science instructor about projects or partnerships at your current campus. Separately, search for programs that explicitly invite community college students. The US Department of Energy’s Community College Internships program provides an example of a dedicated research pathway. Read its current rules directly.",
      },
      {
        heading: "Check both enrollment dates",
        text: "Record your status on the application deadline and on the first day of the placement. If you plan to transfer, ask whether you must remain enrolled at your original institution. Review credit, course and residency conditions for each program individually.",
      },
      {
        heading: "Document what you can do",
        text: "Choose a course assignment that shows a technique or a habit of careful measurement. Explain what you recorded, how you checked it and what you would investigate next. Ask the instructor who saw that work whether they could describe it in a letter.",
      },
      {
        heading: "Plan the commute",
        text: "If the host is a partner university, confirm whether you can access campus transportation and housing. Check which expenses you must pay before support arrives and whether meetings overlap with your transfer orientation.",
      },
    ],
  },
  {
    slug: "remote-research",
    title: "How to evaluate a remote research opportunity",
    description:
      "Ask about supervision, authorized tools and the project deliverable before joining a virtual team.",
    collection: "remote-research",
    related: ["first-research", "research-interview"],
    sources: [
      {
        title: "MIT UROP · Working with mentors",
        url: "https://urop.mit.edu/students/resources/working-with-mentors/",
      },
      {
        title: "FTC · Avoiding scams during a college job search",
        url: "https://consumer.ftc.gov/consumer-alerts/2025/05/college-students-avoid-scammers-while-you-job-hunt",
      },
    ],
    sections: [
      {
        heading: "Define an assignment you can see",
        text: "Ask for an example of an early task. Reviewing published abstracts, testing a script on open data and summarizing methods each produce work that a supervisor can inspect. A vague promise of authorship tells you little about the weekly assignment.",
      },
      {
        heading: "Agree on a communication plan",
        text: "Write down the supervisor’s name, meeting time with time zone, approved communication channel and expected turnaround for questions. Confirm where you may work. Remote participation can still be restricted by location, school or age.",
      },
      {
        heading: "Clarify data boundaries",
        text: "Ask which device and storage system are approved before opening files. Never move restricted records to personal storage or paste them into a public tool. If access is delayed, request a practice task with public or synthetic material from the supervisor.",
      },
      {
        heading: "Check the first milestone",
        text: "A useful checkpoint might be a short discussion of five published abstracts and a list of uncertain terms. Agree on what to send, who will review it and when you can expect the next assignment.",
      },
    ],
  },
  {
    slug: "compare-careers",
    title: "How to compare healthcare careers",
    description:
      "Use one shared question to compare the daily work, training and responsibilities of several professions.",
    collection: "mentoring",
    related: ["clinical-experience", "shadow-a-doctor"],
    sources: [
      {
        title: "AAMC · Five ways to gain experience without shadowing",
        url: "https://students-residents.aamc.org/aspiring-docs-fact-sheets-get-experience/five-ways-gain-experience-without-shadowing",
      },
      {
        title: "AAMC · Deciding on a career in medicine",
        url: "https://students-residents.aamc.org/choosing-medical-career/what-consider-you-decide-career-medicine",
      },
    ],
    sections: [
      {
        heading: "Choose a shared problem",
        text: "Consider a patient preparing to return home after a hospital stay. Which professionals help with movement, medications, transport and follow-up? Pick two roles that sound interesting and find a reliable description of each before arranging conversations.",
      },
      {
        heading: "Ask comparable questions",
        text: "Ask each professional what decisions they make independently, what tasks fill most of the day and when they rely on another team member. Request an example of a routine challenge without anyone’s personal details.",
      },
      {
        heading: "Keep facts separate from preferences",
        text: "Make a two-column comparison. Put training requirements, work setting and typical schedule on one side. Put your reactions to pace, collaboration and problem solving on the other. Verify training requirements with the actual school or licensing body for your location.",
      },
      {
        heading: "Choose a next experiment",
        text: "If one conversation changes your view, test it with an approved observation, a public panel or a second professional in another setting. Write down what surprised you and what you still need to learn.",
      },
    ],
  },
  {
    slug: "deadlines",
    title: "Keeping track of internship deadlines",
    description:
      "Build a small tracker that separates application deadlines, supporting documents and decisions.",
    collection: "internships",
    related: ["recommendations", "applications"],
    sources: [
      {
        title: "Houston Methodist · Summer internship programs",
        url: "https://www.houstonmethodist.org/academic-institute/education/research/summer-internship-program/",
      },
      {
        title: "AAMC · Planning for summer",
        url: "https://students-residents.aamc.org/applying-medical-school/plan-make-most-your-summer-now",
      },
    ],
    sections: [
      {
        heading: "Use one row per submission",
        text: "Record the host, program and cycle, official link, closing date, exact time and time zone. Add columns for the last date checked, next action and confirmation. Avoid storing personal documents or login details in a shared tracker.",
      },
      {
        heading: "Mark separate dependencies",
        text: "A transcript request, recommendation and funding form may each have its own deadline. Add a row for each item with the person responsible and how you can confirm receipt. Work backward from the earliest date rather than the final application deadline.",
      },
      {
        heading: "Treat rolling intake differently",
        text: "If the host says applications are reviewed as they arrive, choose a personal target date and label it as your own. When there’s no stated date, record “unconfirmed” and ask the host. Avoid carrying forward last year’s cutoff.",
      },
      {
        heading: "Close the loop",
        text: "Revisit the official page before submitting, especially if time zones or holidays are involved. Save the receipt privately. Mark the application complete only after checking which supporting items the portal has actually received.",
      },
    ],
  },
  {
    slug: "recommendations",
    title: "Asking for a recommendation letter",
    description:
      "Choose a recommender who knows your work and make it easy for them to submit on time.",
    collection: "internships",
    related: ["deadlines", "research-resume"],
    sources: [
      {
        title: "UC Davis · Asking for letters of recommendation",
        url: "https://www.ucdavis.edu/admissions/blog/the-dos-and-donts-of-asking-for-letters-of-recommendation",
      },
      {
        title: "Oregon State · Requesting a letter of recommendation",
        url: "https://undergradresearch.oregonstate.edu/requesting-letter-recommendation",
      },
    ],
    sections: [
      {
        heading: "Choose evidence over title",
        text: "Read the host’s rules about who can write. If you have a choice, think about who watched you improve a project, help a team or respond to feedback. A specific example gives a reader more to work with than a general compliment.",
      },
      {
        heading: "Make a clear request",
        text: "“Would you be comfortable writing a strong recommendation for my summer internship application? I enjoyed revising the data presentation in your course. The letter is due May 5 through the program portal. I understand if your schedule doesn’t allow it.” Adapt the date and method to the real instructions.",
      },
      {
        heading: "Send a small packet",
        text: "After they agree, provide the official program link, exact deadline and time zone, submission instructions and a concise résumé. Include a reminder of a project you completed together. Ask permission before entering their contact information into a portal.",
      },
      {
        heading: "Respect the process",
        text: "Agree on a reminder date. Check the portal first so you avoid chasing a letter already received. Thank the writer regardless of the outcome and follow the host’s rules for confidential submissions.",
      },
    ],
  },
];

// Versioned editorial release. Future drafts go in the queue below, never in a release batch.
const release: Guide[] = articles.map((article) => ({
  ...article,
  status: "published",
  // Set published to the verified first public release date at launch.
  reviewed: "2026-12-23",
}));
const queue: Guide[] = [];
export const guides = [...release, ...queue].filter(
  (guide) => guide.status === "published",
);
export const findGuide = (slug: string) =>
  guides.find((guide) => guide.slug === slug);
