// Generated from FP's private review build 8c7f47e. Only the selected view and its dependencies are included.
// Lucide icons licensed under ISC. See https://lucide.dev/license
import * as React from "react";
import * as P from "react/jsx-runtime";
import Link from "next/link";
import * as ReactDOM from "react-dom";
import { cn as mergeClasses } from "@/lib/utils";
export const ViewerRole = React.createContext(
  /** @type {string | null} */ (null),
);
function lf(e) {
  switch (e) {
    case "STUDENT":
      return "/dashboard/student";
    case "PARTNER":
      return "/dashboard/partner";
    case "ADMIN":
      return "/dashboard/admin";
    default:
      return "/dashboard";
  }
}
const B = Link;
import { ArrowDown as pa } from "lucide-react";
import { ArrowRight as ge } from "lucide-react";
import { ArrowUpRight as at } from "lucide-react";
import { ArrowUp as vu } from "lucide-react";
import { BadgeCheck as Ma } from "lucide-react";
import { BookOpen as Ft } from "lucide-react";
import { Bookmark as gt } from "lucide-react";
import { Building as Su } from "lucide-react";
import { CalendarDays as ot } from "lucide-react";
import { Check as rt } from "lucide-react";
import { ChevronDown as $a } from "lucide-react";
import { ChevronLeft as Jn } from "lucide-react";
import { ChevronRight as $n } from "lucide-react";
import { CircleCheckBig as tn } from "lucide-react";
import { CirclePlay as Da } from "lucide-react";
import { ClipboardCheck as an } from "lucide-react";
import { Compass as po } from "lucide-react";
import { FileText as ei } from "lucide-react";
import { FolderOpen as Iu } from "lucide-react";
import { GraduationCap as qt } from "lucide-react";
import { HandHeart as ti } from "lucide-react";
import { Hospital as Ru } from "lucide-react";
import { Image as Au } from "lucide-react";
import { Landmark as oi } from "lucide-react";
import { Leaf as ri } from "lucide-react";
import { List as Os } from "lucide-react";
import { LockKeyhole as Ht } from "lucide-react";
import { Mail as Yt } from "lucide-react";
import { MapPin as eo } from "lucide-react";
import { Map as Du } from "lucide-react";
import { Menu as ur } from "lucide-react";
import { MicVocal as rn } from "lucide-react";
import { Microscope as Pu } from "lucide-react";
import { MoveRight as Bu } from "lucide-react";
import { NotebookPen as zu } from "lucide-react";
import { Plus as qu } from "lucide-react";
import { Radio as Hu } from "lucide-react";
import { Search as Oa } from "lucide-react";
import { ShieldCheck as ma } from "lucide-react";
import { SlidersHorizontal as si } from "lucide-react";
import { Sprout as li } from "lucide-react";
import { TrainFront as Gu } from "lucide-react";
import { UsersRound as Ao } from "lucide-react";
import { Users as to } from "lucide-react";
import { X as nt } from "lucide-react";
const Se = mergeClasses;

const i = P.jsx;
const l = P.jsxs;
function Ut({ compact: e = !1, className: t, href: a = "/" }) {
  return l(B, {
    "aria-label": "Future Physicians home",
    className: Se("fp-wordmark", t),
    href: a,
    children: [
      l("svg", {
        "aria-hidden": "true",
        viewBox: "0 0 48 46",
        fill: "currentColor",
        children: [
          i("path", {
            d: "M24 5C8-6 0 7 1 18c1 11 13 20 23 26C35 37 47 28 47 17 47 6 38-5 24 5Z",
          }),
          i("path", {
            d: "m8 13 14 6v15L8 27Zm32 0-14 6v15l14-7Z",
            fill: "var(--brand-paper)",
          }),
        ],
      }),
      !e && i("span", { children: "Future Physicians" }),
    ],
  });
}
function ye(e) {
  return i("img", { ...e, alt: e.alt ?? "" });
}
function hf({ slant: e = !1, down: t = !1, long: a = !1 }) {
  return i(t ? pa : e ? at : a ? Bu : ge, {
    className: "arrow",
    "aria-hidden": "true",
    size: 19,
    strokeWidth: 1.9,
  });
}
function Wg({
  href: e,
  children: t,
  className: a = "",
  down: o = !1,
  slant: r = !1,
}) {
  return l("a", {
    className: "button " + a,
    href: e,
    children: [t, i(hf, { down: o, slant: r })],
  });
}
function M0(e) {
  if (
    !e ||
    !e.startsWith("/") ||
    e.startsWith("//") ||
    e.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(e)
  )
    return !1;
  try {
    let t = new URL(e, "https://futurephysicians.org");
    return (
      t.origin === "https://futurephysicians.org" && !t.username && !t.password
    );
  } catch {
    return !1;
  }
}
function D0(e, t = "/dashboard", a = []) {
  if (M0(e)) return e;
  if (
    !e ||
    e.startsWith("//") ||
    e.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(e)
  )
    return t;
  try {
    let o = new URL(e);
    if (
      (o.protocol !== "https:" && o.protocol !== "http:") ||
      !o.hostname ||
      o.username ||
      o.password ||
      !new Set(
        ["https://futurephysicians.org", void 0, ...a]
          .map(lM)
          .filter((s) => !!s),
      ).has(o.origin)
    )
      return t;
    let n = `${o.pathname}${o.search}${o.hash}`;
    return M0(n) ? n : t;
  } catch {
    return t;
  }
}
function lM(e) {
  if (!e) return null;
  try {
    let t = new URL(e);
    return (t.protocol === "https:" || t.protocol === "http:") &&
      t.hostname &&
      !t.username &&
      !t.password
      ? t.origin
      : null;
  } catch {
    return null;
  }
}
function _t({ name: e = "atlas", className: t = "" }) {
  let a = {
      cardfile: [880, 581, 440],
      arrival: [1248, 832, 600],
      shelf: [830, 245, 425],
      atlas: [1500, 555, 730],
      gateway: [960, 1440, 556],
      labhouse: [830, 302, 425],
      registry: [830, 332, 425],
    }[e],
    o = "/model/guide/" + e;
  return i(ye, {
    alt: "",
    className: t,
    width: a[0],
    height: a[1],
    src: o + ".webp",
    srcSet: o + "-sm.webp " + a[2] + "w, " + o + ".webp " + a[0] + "w",
    sizes:
      e === "cardfile"
        ? "(min-width:1200px) 380px,300px"
        : e === "arrival"
          ? "(max-width:800px) 90vw, (max-width:1300px) 51vw, 680px"
          : e === "shelf" || e === "atlas"
            ? "(max-width:680px) 96vw, (max-width:1200px) 53vw, 680px"
            : e === "gateway"
              ? "(max-width:620px) 95vw, 490px"
              : "(max-width:600px) 44vw, 340px",
    fetchPriority:
      e === "arrival" || e === "atlas" || e === "gateway" ? "high" : "auto",
    decoding: "async",
  });
}
import { Dialog as it } from "@base-ui/react/dialog";
function Kt({ children: e, className: t }) {
  return i("div", {
    className: Se(
      "mx-auto w-full max-w-[1240px] pr-[max(1.25rem,env(safe-area-inset-right))] pl-[max(1.25rem,env(safe-area-inset-left))] sm:pr-[max(2rem,env(safe-area-inset-right))] sm:pl-[max(2rem,env(safe-area-inset-left))]",
      t,
    ),
    children: e,
  });
}
function gr({ align: e = "left", description: t, eyebrow: a, title: o }) {
  return l("div", {
    className: Se(
      "fp-section-title min-w-0 max-w-2xl",
      e === "center" && "mx-auto text-center",
    ),
    children: [
      a ? i("p", { className: "fp-kicker", children: a }) : null,
      i("h2", {
        className: Se(
          "text-balance text-3xl font-semibold tracking-[-0.035em] text-brand-navy sm:text-4xl",
          a && "mt-3",
        ),
        children: o,
      }),
      t
        ? i("div", {
            className:
              "mt-4 text-pretty text-base leading-7 text-muted-foreground sm:text-lg",
            children: t,
          })
        : null,
    ],
  });
}
function yb({ art: e, className: t }) {
  return i(ye, {
    src: "/model/" + e + ".webp",
    alt: "",
    width: 600,
    height: 500,
    className: Se("fp-miniature", t),
    decoding: "async",
  });
}
function yt({
  actions: e,
  description: t,
  eyebrow: a,
  title: o,
  art: r,
  note: n,
}) {
  return i("section", {
    className: Se("fp-intro", r ? "fp-illustrated" : "fp-document"),
    "data-art": r,
    children: i(Kt, {
      children: l("div", {
        className: "fp-intro-content",
        children: [
          l("div", {
            className: "fp-intro-title",
            children: [
              i("p", { className: "fp-kicker", children: a }),
              i("h1", { children: o }),
            ],
          }),
          r &&
            i("div", {
              className: "fp-plinth",
              "aria-hidden": "true",
              children: i(yb, { art: r }),
            }),
          l("div", {
            className: "fp-invitation",
            children: [
              i("div", { className: "fp-summary", children: t }),
              e && i("div", { className: "fp-next", children: e }),
              n && i("div", { className: "fp-action-note", children: n }),
            ],
          }),
        ],
      }),
    }),
  });
}
var je =
  "inline-flex min-h-11 min-w-0 max-w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-sm font-semibold text-primary-foreground shadow-[0_8px_24px_rgba(18,73,40,0.18)] transition duration-200 hover:-translate-y-0.5 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
var de =
  "inline-flex min-h-11 min-w-0 max-w-full items-center justify-center gap-2 rounded-full border border-border bg-white px-5 py-2.5 text-center text-sm font-semibold text-brand-navy shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-blue-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
var xP = {
  blue: "border-y border-border bg-blue-surface/45",
  white: "bg-page",
};
function no({ children: e, className: t, id: a, tone: o = "white" }) {
  return i("section", {
    className: Se("fp-section py-10 sm:py-14 lg:py-20", xP[o], t),
    id: a,
    children: i(Kt, { children: e }),
  });
}
function Gk({ definition: e, label: t, value: a }) {
  return l("article", {
    className: "fp-metric",
    children: [
      i("p", {
        className: "text-3xl font-semibold tracking-[-0.04em] text-primary",
        children: a,
      }),
      i("h3", {
        className: "mt-2 text-sm font-semibold text-brand-navy",
        children: t,
      }),
      e
        ? i("div", {
            className:
              "mt-3 border-t border-border pt-3 text-xs leading-5 text-muted-foreground",
            children: e,
          })
        : null,
    ],
  });
}
function bt({ actions: e, description: t, eyebrow: a, title: o }) {
  return i(no, {
    tone: "blue",
    children: l("div", {
      className: "fp-closing",
      children: [
        l("div", {
          className: "max-w-2xl",
          children: [
            i("p", {
              className:
                "text-xs font-bold uppercase tracking-[0.2em] text-[var(--brand-leaf)]",
              children: a,
            }),
            i("h2", {
              className:
                "mt-3 text-balance text-3xl font-semibold tracking-[-0.035em] sm:text-4xl",
              children: o,
            }),
            i("div", {
              className: "mt-4 text-pretty text-base leading-7 text-[#edf1de]",
              children: t,
            }),
          ],
        }),
        i("div", {
          className: "flex flex-wrap gap-3 lg:justify-end",
          children: e,
        }),
      ],
    }),
  });
}
var q = {
  name: "Future Physicians",
  shortName: "FP",
  url: "https://futurephysicians.org",
  description:
    "Future Physicians helps students discover, apply to, and manage verified healthcare opportunities from one profile.",
  emails: {
    support: "support@futurephysicians.org",
    partnerships: "outreach@futurephysicians.org",
    fundraising: "fundraising@futurephysicians.org",
  },
  mailto: {
    support: "mailto:support@futurephysicians.org",
    partnerships:
      "mailto:outreach@futurephysicians.org?subject=Future%20Physicians%20Partnership%20Inquiry",
    fundraising:
      "mailto:fundraising@futurephysicians.org?subject=Funding%20Future%20Physicians",
  },
  contact: {
    generalSupport: { id: "general-support", href: "/contact#general-support" },
    partnerships: { id: "partnerships", href: "/contact#partnerships" },
    fundraising: { id: "fundraising", href: "/contact#fundraising" },
  },
  links: {
    chapterApplication:
      "https://docs.google.com/forms/d/e/1FAIpQLSeT-FOoYXGwLMgDIqr-kTCPGceFSnkgn_FAyp3C_9M9eo6y3g/viewform",
    donation: "https://hcb.hackclub.com/donations/start/future-physicians",
    instagram: "https://www.instagram.com/futurephysiciansmedia/",
    linkedin: "https://www.linkedin.com/company/104746121/",
    newsletter: "https://futurephysicians.substack.com/",
    seminarRecording: "https://www.youtube.com/watch?v=6U2EA3O12YY",
    tiktok: "https://www.tiktok.com/@futurephysicians.org",
  },
  fiscalSponsor: {
    legalName: "The Hack Foundation",
    publicName: "Hack Club",
    relationship:
      "Future Physicians is fiscally sponsored by The Hack Foundation (d.b.a. Hack Club), a 501(c)(3) nonprofit.",
    donationNotice:
      "Donations are processed through HCB. Donors receive the official receipt from HCB and should retain it. Tax treatment depends on applicable law and the receipt, and HCB fees and terms can change.",
  },
};
var oe = {
  slug: "global-healthcare-seminar-2025",
  title: "Future Physicians Global Healthcare Seminar",
  date: "September 27, 2025",
  isoDate: "2025-09-27",
  status: "Event completed",
  description:
    "The seminar brought together students and healthcare speakers for discussions about pathways into medicine.",
  metricsAsOf: { date: "September 27, 2025", isoDate: "2025-09-27" },
  metrics: [
    {
      value: "825",
      label: "Registrations",
      definition: "People who completed registration for this seminar.",
    },
    {
      value: "500",
      label: "Live attendees",
      definition: "People reported as attending the live seminar.",
    },
    {
      value: "225",
      label: "Peak viewers",
      definition:
        "The highest reported number of concurrent viewers during the live seminar.",
    },
    {
      value: "30,000+",
      label: "Watch minutes",
      definition: "Total watch minutes reported for this seminar.",
    },
    {
      value: "50+",
      label: "Countries represented",
      definition: "Countries represented among reported seminar participants.",
    },
    {
      value: "300+",
      label: "Audience questions",
      definition: "Questions reported as submitted by the seminar audience.",
    },
  ],
  recognition: ["UC Riverside", "The George Washington University"],
};
var bb = [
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
          "Some applications are managed through the FP Dashboard, while others redirect to an organization\u2019s official application path. In either case, you can use the dashboard to keep deadlines, progress, and next steps organized.",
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
var vb = bb.flatMap((e) => [...e.items]);
var SP = new Map(vb.map((e) => [e.id, e]));
function xb(e) {
  return e.map((t) => {
    let a = SP.get(t);
    if (!a) throw new Error(`Unknown FAQ id: ${t}`);
    return a;
  });
}
var Vk = xb([
  "student-profile-eligibility",
  "recommendation-eligibility",
  "application-process",
]);
var Xk = xb([
  "partner-inquiry",
  "organization-verification",
  "partner-data-access",
]);
var Ic = "/opportunities";
var Me = {
  directory: Ic,
  internship: Ic + "?type=INTERNSHIP",
  shadowing: Ic + "?type=SHADOWING",
  research: Ic + "?type=RESEARCH",
  volunteering: Ic + "?type=VOLUNTEERING",
  partners: "/partners",
  support: "/support",
  partnerContact: q.contact.partnerships.href,
  funding: q.contact.fundraising.href,
  contact: "/contact",
  events: "/events",
  chapters: "/chapters",
  about: "/about",
  impact: "/impact",
  students: "/students",
  faq: "/faq",
  signIn: "/sign-in",
  seminar: "/events/" + oe.slug,
  ...q.links,
};
var Wk = [
  {
    name: "Students",
    action: "Browse opportunities",
    href: Me.directory,
    photo: "researcher",
  },
  {
    name: "Program Partners",
    action: "Start a partnership",
    href: Me.partners,
    photo: "labcoach",
  },
  {
    name: "Sponsors",
    action: "Explore sponsorship",
    href: Me.support,
    photo: "auditorium",
  },
];
var LP = [
  {
    id: "school",
    name: "School",
    title: "Student chapters",
    photo: "lawn",
    action: "Explore chapters",
    href: Me.chapters,
    extraHref: Me.chapterApplication,
  },
  {
    id: "hospital",
    name: "Hospital",
    title: "Clinical shadowing",
    photo: "clinic",
    action: "Find shadowing",
    href: Me.shadowing,
    extraHref: Me.internship,
  },
  {
    id: "lab",
    name: "Lab",
    title: "Research programs",
    photo: "lab",
    action: "Discover research",
    href: Me.research,
    extraHref: Me.internship,
  },
  {
    id: "community",
    name: "Community",
    title: "Volunteering",
    photo: "together",
    action: "Find volunteer roles",
    href: Me.volunteering,
    extraHref: Me.events,
  },
];
var CP = q.contact.generalSupport.href;
var Rp = LP.map((e, t) => ({
  ...e,
  extra: ["Chapter form", "Internships", "Internships", "Explore events"][t],
  copy: [
    "Meet classmates interested in healthcare. Join or start a school chapter.",
    "See what a clinician\u2019s day looks like. Compare specialties and check who can observe.",
    "Find a research team studying questions that interest you. Check who can apply.",
    "Find service roles with hospitals and community groups that fit your schedule.",
  ][t],
}));
var Nc = "November 2026";
var cl = [
  { value: "3,000+", label: "Students served" },
  { value: "$500K", label: "in funding" },
];
var bo = [
  {
    id: "access",
    name: "Access",
    landmark: "Conservatory",
    title: "Student access & leadership",
    caption: "200 verified listings",
    captionDate: "Nov 2026",
    period: Nc,
    message: [
      "FP listed ",
      "200 verified healthcare opportunities",
      ". Chapter leaders share these resources, organize workshops and plan service activities with classmates.",
    ],
    action: "Browse opportunities",
    href: Me.directory,
  },
  {
    id: "funding",
    name: "Funding",
    landmark: "Bridge",
    title: "Youth-intern wage funding",
    caption: "$500K in wage funding",
    captionDate: "Nov 2026",
    period: Nc,
    message: [
      "FP supervised ",
      "~300 youth interns",
      ". The $500K reflects documented or approved wage funding facilitated through partner programs. FP did not raise these funds or pay interns directly.",
    ],
    action: "Support student programs",
    href: Me.support,
  },
  {
    id: "seminar",
    name: "Seminar",
    landmark: "Pavilion",
    title: "Global Healthcare Seminar",
    caption: oe.metrics[0].value + " registrations",
    captionDate: oe.date.replace("September", "Sep"),
    period: "Completed event \xB7 " + oe.date,
    message: [
      "",
      oe.metrics[0].value + " people registered",
      " for this event. Students heard from healthcare speakers and asked questions about careers in medicine.",
    ],
    action: "View the seminar recap",
    href: Me.seminar,
  },
  {
    id: "reach",
    name: "Social media",
    landmark: "Lighthouse",
    title: "20K followers",
    caption: "20K followers",
    captionDate: "Combined",
    period: "FP estimate \xB7 " + Nc,
    message: [
      "FP\u2019s estimate of ",
      "20K followers",
      " combines TikTok, LinkedIn and Instagram followers with newsletter subscribers, counted by channel.",
    ],
    action: "Follow FP on LinkedIn",
    href: q.links.linkedin,
  },
];
var yr = [
  {
    id: "directory",
    name: "Directory",
    object: "Microscope",
    kind: "External providers",
    title: "Opportunity directory",
    description:
      "Find healthcare research, volunteering and service roles in one place. Check eligibility, then follow each provider\u2019s application process.",
    action: "Browse opportunities",
    href: Me.directory,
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
    href: Me.chapters,
  },
  {
    id: "event",
    name: "Seminar",
    object: "Microphone",
    kind: "Past event \xB7 " + oe.date,
    title: "Global Healthcare Seminar",
    description:
      "Hear how healthcare professionals chose their fields. Revisit student questions and watch the recording of this past event.",
    action: "View recap & recording",
    href: Me.seminar,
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
    href: CP,
  },
];
var jk = [
  {
    art: "scope",
    advice:
      "Compare the host, dates, education level and application method. A verified listing alone does not establish an FP partnership.",
  },
  {
    art: "school",
    advice:
      "Ask FP about a group at your school or submit a request to start a new chapter. FP reviews each new chapter.",
  },
  {
    art: "stage",
    advice:
      "The September 2025 session is available as a recording. Visit Events for future announcements.",
  },
  {
    art: "bag",
    advice:
      "These were supervised FP assignments through workforce programs. For opportunities with other hosts, check the internship directory.",
  },
];
function Sb() {
  return l(P.Fragment, {
    children: [
      i("div", {
        className: "fp-program-intro",
        children: l(Kt, {
          children: [
            i("p", { className: "fp-kicker", children: "Programs" }),
            l("h1", {
              children: [
                "How would you like ",
                i("em", { children: "to learn?" }),
              ],
            }),
            i("p", {
              children:
                "Explore a role with a healthcare provider, meet students at your school or hear directly from professionals.",
            }),
            i("nav", {
              "aria-label": "Jump to a program",
              className: "fp-program-nav",
              children: yr.map((e, t) =>
                l(
                  "a",
                  {
                    href: "#" + e.id,
                    children: [
                      l("span", { children: ["0", t + 1] }),
                      e.name,
                      i(pa, { "aria-hidden": "true", size: 16 }),
                    ],
                  },
                  e.id,
                ),
              ),
            }),
          ],
        }),
      }),
      i(Kt, {
        className: "fp-programs",
        children: yr.map((e, t) =>
          l(
            "section",
            {
              id: e.id,
              tabIndex: -1,
              "aria-labelledby": "program-" + e.id,
              className: "fp-program-row",
              children: [
                i("div", {
                  className: "fp-object",
                  children: i(yb, { art: jk[t].art }),
                }),
                l("div", {
                  className: "fp-program-heading",
                  children: [
                    l("p", {
                      className: "fp-kicker",
                      children: ["0", t + 1, " \xB7 ", e.kind],
                    }),
                    i("h2", { id: "program-" + e.id, children: e.title }),
                  ],
                }),
                l("div", {
                  className: "fp-program-copy",
                  children: [
                    i("p", { children: e.description }),
                    i("p", { children: jk[t].advice }),
                    l("div", {
                      className: "fp-next",
                      children: [
                        l(B, {
                          className: je,
                          href: e.href,
                          children: [
                            e.action,
                            i(ge, { "aria-hidden": "true", size: 18 }),
                          ],
                        }),
                        t === 2 &&
                          i(B, {
                            className: de,
                            href: "/events",
                            children: "All events",
                          }),
                        t === 3 &&
                          i(B, {
                            className: de,
                            href: Me.internship,
                            children: "Other internships",
                          }),
                      ],
                    }),
                  ],
                }),
              ],
            },
            e.id,
          ),
        ),
      }),
      i(bt, {
        eyebrow: "For organizations",
        title: "Have a program to share?",
        description:
          "Discuss a placement with the outreach team or explore how your organization could support student access.",
        actions: l(P.Fragment, {
          children: [
            i(B, {
              className: je,
              href: "/partners",
              children: "Offer a program",
            }),
            i(B, { className: de, href: "/support", children: "Support FP" }),
          ],
        }),
      }),
    ],
  });
}
const Ap = React;
const Kk = ReactDOM;
function wP(e, t, a) {
  let o = t.currentTarget,
    r = e.item.getBoundingClientRect(),
    n = o.getBoundingClientRect(),
    s = o.closest("ol,[role=group]")?.getBoundingClientRect(),
    u = document.getElementById(a),
    c = (u?.closest("[data-preview-panel]") ?? u)?.getBoundingClientRect();
  if (!s || !c) return !1;
  let d = t.clientX,
    p = t.clientY,
    f = d - e.x,
    g = p - e.y,
    m = Math.abs(r.top - n.top) < 4 && c.top >= s.bottom - 2,
    v = Math.abs(r.left - n.left) < 4 && c.left >= s.right - 2;
  if (
    m &&
    p > n.top + n.height * 0.65 &&
    p - e.fromY > 6 &&
    g >= 0 &&
    Math.abs(f) < n.width * 0.76
  ) {
    let S = d + ((c.top - p) * (d - e.fromX)) / (p - e.fromY);
    return S >= c.left - 10 && S <= c.right + 10;
  }
  if (
    v &&
    d > n.left + n.width * 0.65 &&
    d - e.fromX > 6 &&
    f >= 0 &&
    Math.abs(g) < n.height * 0.76
  ) {
    let S = p + ((c.left - d) * (p - e.fromY)) / (d - e.fromX);
    return S >= c.top - 10 && S <= c.bottom + 10;
  }
  return !1;
}
function _e(e = 0) {
  let [t, a] = (0, Ap.useState)(e),
    o = (0, Ap.useRef)(null);
  function r(s) {
    ((o.current = null), a(s));
  }
  function n(s, u) {
    return {
      "data-preview": s,
      "aria-controls": u,
      "aria-pressed": s === t,
      tabIndex: s === t ? 0 : -1,
      onPointerMove: (d) => {
        if (d.pointerType === "touch" || d.buttons) return;
        let p = d.currentTarget,
          f = d.clientX,
          g = d.clientY,
          m = o.current;
        if (!(m && m.x === f && m.y === g)) {
          if (m && (m.item === p || wP(m, d, u))) {
            ((m.x = f), (m.y = g));
            return;
          }
          ((o.current = { item: p, x: f, y: g, fromX: f, fromY: g }),
            s !== t && (0, Kk.flushSync)(() => a(s)));
        }
      },
      onPointerLeave(d) {
        let p = d.currentTarget.closest("[role=group],ol");
        (!(d.relatedTarget instanceof Element) ||
          !p?.contains(d.relatedTarget)) &&
          (o.current = null);
      },
      onFocus: () => r(s),
      onClick: () => r(s),
      onKeyDown(d) {
        if (d.altKey || d.ctrlKey || d.metaKey || d.shiftKey) return;
        let p = [
          "ArrowRight",
          "ArrowDown",
          "ArrowLeft",
          "ArrowUp",
          "Home",
          "End",
        ];
        if (!p.includes(d.key)) return;
        let f = d.currentTarget
          .closest("[role=group],ol")
          ?.querySelectorAll("button[data-preview]");
        if (!f?.length) return;
        d.preventDefault();
        let g = f.length,
          m =
            d.key === "Home"
              ? 0
              : d.key === "End"
                ? g - 1
                : (s + (p.indexOf(d.key) < 2 ? 1 : g - 1)) % g;
        f[m].focus();
      },
    };
  }
  return { index: t, show: r, choice: n };
}
function Fe({ index: e, children: t, id: a, className: o = "" }) {
  return i("div", {
    id: a,
    className: "exp-readout " + o,
    "aria-live": "polite",
    "aria-atomic": "true",
    children: t.map((r, n) =>
      i(
        "div",
        {
          "aria-hidden": n !== e,
          inert: n !== e,
          "data-shown": n === e,
          children: r,
        },
        n,
      ),
    ),
  });
}
function Mp({ intent: e = "student", returnTo: t, role: a }) {
  if (a) {
    let r =
      a === "PARTNER"
        ? "Open Partner Dashboard"
        : a === "ADMIN" || a === "SUPER_ADMIN"
          ? "Open Admin"
          : "Open Dashboard";
    return { href: lf(a), label: r, linkType: "internal" };
  }
  if (e === "partner")
    return {
      href: q.contact.partnerships.href,
      label: "Contact Our Outreach Team",
      linkType: "internal",
    };
  let o = D0(t, "/dashboard/student/onboarding");
  return {
    href: `/sign-up?redirect_url=${encodeURIComponent(o)}`,
    label: "Create Free Profile",
    linkType: "internal",
    prefetch: !1,
  };
}
function $k({
  role: e,
  className: t,
  intent: a = "student",
  returnTo: o,
  variant: r = "primary",
}) {
  let n = Mp({ intent: a, returnTo: o, role: e }),
    s = Se(r === "primary" ? je : de, t),
    u = l(P.Fragment, {
      children: [
        n.label,
        i(ge, { "aria-hidden": "true", className: "size-4" }),
      ],
    });
  return i(B, {
    className: s,
    href: n.href,
    prefetch: n.prefetch,
    children: u,
  });
}
function Rc(props) {
  return i($k, { ...props, role: React.useContext(ViewerRole) });
}
const e2 = React;
function t2() {
  return window.matchMedia("(min-width: 640px)");
}
function IP(e) {
  let t = t2();
  return (
    t.addEventListener("change", e),
    () => t.removeEventListener("change", e)
  );
}
var NP = () => t2().matches;
var RP = () => !1;
function a2({ title: e, children: t }) {
  return (0, e2.useSyncExternalStore)(IP, NP, RP)
    ? l("div", {
        children: [
          i("h2", {
            className: "text-sm font-semibold text-brand-navy",
            children: e,
          }),
          t,
        ],
      })
    : l("details", {
        className: "fp-footer-group",
        children: [
          l("summary", {
            children: [e, " ", i($a, { "aria-hidden": !0, size: 17 })],
          }),
          t,
        ],
      });
}
var dl = {
  together: {
    width: 1200,
    height: 800,
    alt: "Four students walking across a sunny campus together.",
    photographer: "RDNE Stock project",
    source:
      "https://www.pexels.com/photo/happy-college-students-standing-together-7683685/",
    licenseUrl: "https://www.pexels.com/license/",
  },
  lab: {
    width: 1500,
    height: 1e3,
    alt: "A woman in a white coat looks into a microscope as a group works behind her.",
    photographer: "Yusuf \xC7elik",
    source:
      "https://www.pexels.com/photo/female-scientist-using-microscope-in-laboratory-32213405/",
    licenseUrl: "https://www.pexels.com/license/",
  },
  clinic: {
    width: 1e3,
    height: 667,
    alt: "Two healthcare professionals discuss a file in a clinic.",
    photographer: "RDNE Stock project",
    source:
      "https://www.pexels.com/photo/medical-practitioners-having-a-discussion-6129589/",
    licenseUrl: "https://www.pexels.com/license/",
  },
  researcher: {
    width: 1600,
    height: 900,
    alt: "A researcher smiles beside a microscope in a blue-lit lab.",
    photographer: "Artem Podrez",
    source:
      "https://www.pexels.com/photo/a-man-looking-at-the-camera-while-smiling-5726811/",
    licenseUrl: "https://www.pexels.com/license/",
  },
  lawn: {
    width: 1450,
    height: 967,
    alt: "Three students sit on the grass with a laptop and books outside a brick building.",
    photographer: "Keira Burton",
    source:
      "https://www.pexels.com/photo/cheerful-multiethnic-students-with-books-sitting-near-university-6146978/",
    licenseUrl: "https://www.pexels.com/license/",
  },
  labcoach: {
    width: 990,
    height: 1760,
    alt: "Two researchers in white coats lean over their work at a lab bench.",
    photographer: "Artem Podrez",
    source:
      "https://www.pexels.com/photo/young-chemists-working-together-inside-a-laboratory-8532871/",
    licenseUrl: "https://www.pexels.com/license/",
  },
  auditorium: {
    width: 1650,
    height: 1100,
    alt: "A speaker on a blue-lit stage faces an audience in a tiered auditorium.",
    photographer: "Marwen Larafa",
    source:
      "https://unsplash.com/photos/speaker-presenting-to-large-audience-in-auditorium-_96edJ8IVC4",
    licenseUrl: "https://unsplash.com/license",
  },
};
function ki({ className: e, platform: t }) {
  return t === "substack"
    ? l("svg", {
        "aria-hidden": "true",
        className: Se("size-5", e),
        "data-substack-mark": "",
        focusable: "false",
        viewBox: "0 0 1000 1000",
        children: [
          i("path", {
            d: "M764.166 348.371H236.319V419.402H764.166V348.371Z",
            fill: "#FF6719",
          }),
          i("path", {
            d: "M236.319 483.752V813.999L500.231 666.512L764.19 813.999V483.752H236.319Z",
            fill: "#FF6719",
          }),
          i("path", {
            d: "M764.166 213H236.319V284.019H764.166V213Z",
            fill: "#FF6719",
          }),
        ],
      })
    : t === "instagram"
      ? l("svg", {
          "aria-hidden": "true",
          className: Se("size-5", e),
          fill: "none",
          focusable: "false",
          viewBox: "0 0 24 24",
          children: [
            i("rect", {
              height: "18",
              rx: "5",
              stroke: "currentColor",
              strokeWidth: "2",
              width: "18",
              x: "3",
              y: "3",
            }),
            i("circle", {
              cx: "12",
              cy: "12",
              r: "4",
              stroke: "currentColor",
              strokeWidth: "2",
            }),
            i("circle", {
              cx: "17.4",
              cy: "6.7",
              fill: "currentColor",
              r: "1.15",
            }),
          ],
        })
      : t === "tiktok"
        ? l("svg", {
            "aria-hidden": "true",
            className: Se("size-5", e),
            fill: "none",
            focusable: "false",
            viewBox: "0 0 24 24",
            children: [
              i("path", {
                d: "M15.1 4v11.15a4.35 4.35 0 1 1-3.55-4.28",
                stroke: "currentColor",
                strokeLinecap: "round",
                strokeLinejoin: "round",
                strokeWidth: "2.25",
              }),
              i("path", {
                d: "M15.1 4c.45 2.82 2.15 4.38 4.9 4.62",
                stroke: "currentColor",
                strokeLinecap: "round",
                strokeLinejoin: "round",
                strokeWidth: "2.25",
              }),
            ],
          })
        : i("svg", {
            "aria-hidden": "true",
            className: Se("size-5", e),
            fill: "currentColor",
            focusable: "false",
            viewBox: "0 0 24 24",
            children: i("path", {
              d: "M6.55 8.2H3.3v12.5h3.25V8.2ZM4.92 3.25a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8ZM9.25 8.2h3.12v1.72h.05c.43-.82 1.5-2.12 3.63-2.12 3.88 0 4.6 2.55 4.6 5.87v7.03H17.4v-6.23c0-1.49-.03-3.4-2.08-3.4-2.08 0-2.4 1.62-2.4 3.29v6.34H9.67V8.2h-.42Z",
            }),
          });
}
var EP = [
  {
    title: "Explore",
    links: [
      { href: "/opportunities", label: "Opportunities" },
      { href: "/programs", label: "Programs" },
      { href: "/events", label: "Events" },
      { href: "/students", label: "For Students" },
    ],
  },
  {
    title: "Get involved",
    links: [
      { href: "/partners", label: "Partners" },
      { href: "/chapters", label: "Chapters" },
      { href: "/support", label: "Support Us" },
    ],
  },
  {
    title: "Organization",
    links: [
      { href: "/about", label: "About" },
      { href: "/impact", label: "Impact" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/sign-in", label: "Sign In" },
      { href: "/dashboard", label: "Dashboard" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: "/accessibility", label: "Accessibility" },
      { href: "/data-deletion", label: "Data requests" },
    ],
  },
];
var TP = [
  {
    ariaLabel: "Follow Future Physicians on Instagram",
    href: q.links.instagram,
    platform: "instagram",
  },
  {
    ariaLabel: "Follow Future Physicians on TikTok",
    href: q.links.tiktok,
    platform: "tiktok",
  },
  {
    ariaLabel: "Follow Future Physicians on LinkedIn",
    href: q.links.linkedin,
    platform: "linkedin",
  },
];
function o2({ year: e = new Date().getUTCFullYear() } = {}) {
  return i("footer", {
    className: "fp-footer border-t border-border bg-page",
    children: l(Kt, {
      className: "py-7 sm:py-16",
      children: [
        l("div", {
          className: "fp-dispatch",
          children: [
            l("div", {
              children: [
                i("h2", {
                  className: "fp-display",
                  children: "News from Future Physicians",
                }),
                i("p", {
                  children:
                    "Get new opportunities and event updates in your inbox.",
                }),
              ],
            }),
            l("a", {
              href: q.links.newsletter,
              target: "_blank",
              rel: "noopener noreferrer",
              className: "fp-newsletter",
              "data-social-link": "substack",
              "aria-label": "Future Physicians newsletter on Substack",
              children: [
                "Read on Substack",
                " ",
                i(ki, { className: "size-5", platform: "substack" }),
              ],
            }),
          ],
        }),
        l("div", {
          className:
            "mt-7 grid gap-6 sm:mt-12 sm:gap-10 lg:grid-cols-[1.1fr_2fr]",
          children: [
            l("div", {
              children: [
                i(Ut, {}),
                i("p", {
                  className:
                    "mt-5 max-w-sm text-sm leading-6 text-muted-foreground",
                  children:
                    "Explore healthcare opportunities, save listings and keep track of applications.",
                }),
                i("p", {
                  className:
                    "mt-4 max-w-sm text-xs leading-5 text-muted-foreground",
                  children: q.fiscalSponsor.relationship,
                }),
                i("div", {
                  "aria-label": "Future Physicians social channels",
                  className: "mt-5 flex flex-wrap gap-3",
                  role: "group",
                  children: TP.map((t) =>
                    i(
                      "a",
                      {
                        "aria-label": t.ariaLabel,
                        className:
                          "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-white text-brand-navy shadow-sm transition hover:-translate-y-0.5 hover:border-primary/35 hover:bg-blue-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                        "data-social-link": t.platform,
                        href: t.href,
                        rel: "noopener noreferrer",
                        target: "_blank",
                        children: i(ki, {
                          className: "size-[22px]",
                          platform: t.platform,
                        }),
                      },
                      t.platform,
                    ),
                  ),
                }),
              ],
            }),
            i("div", {
              className: "fp-footlinks sm:grid sm:grid-cols-4 sm:gap-6",
              children: EP.map((t) =>
                i(
                  a2,
                  {
                    title: t.title,
                    children: i("ul", {
                      className: "mt-2",
                      children: t.links.map((a) =>
                        i(
                          "li",
                          {
                            children: i(B, {
                              className:
                                "inline-flex min-h-11 min-w-11 items-center rounded text-sm text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              href: a.href,
                              prefetch: a.href.startsWith("/dashboard")
                                ? !1
                                : void 0,
                              children: a.label,
                            }),
                          },
                          a.href,
                        ),
                      ),
                    }),
                  },
                  t.title,
                ),
              ),
            }),
          ],
        }),
        l("details", {
          className: "fp-credits",
          children: [
            i("summary", { children: "Illustrations & photo credits" }),
            i("p", {
              id: "credits",
              children:
                "The architectural models and landscapes are AI illustrations. Photographs show representative settings and activities. They do not identify FP participants or partner sites.",
            }),
            i("ul", {
              children: Object.entries(dl).map(([t, a]) =>
                i(
                  "li",
                  {
                    children: l("a", {
                      href: a.source,
                      rel: "noreferrer",
                      children: [
                        a.photographer,
                        " \xB7",
                        " ",
                        a.source.includes("unsplash") ? "Unsplash" : "Pexels",
                        l("span", {
                          className: "sr-only",
                          children: [" \u2014 ", a.alt],
                        }),
                      ],
                    }),
                  },
                  t,
                ),
              ),
            }),
            l("p", {
              children: [
                "See the ",
                i("a", { href: dl.lab.licenseUrl, children: "Pexels license" }),
                " and the",
                " ",
                i("a", {
                  href: dl.auditorium.licenseUrl,
                  children: "Unsplash license",
                }),
                ".",
              ],
            }),
          ],
        }),
        l("div", {
          className:
            "mt-6 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between",
          children: [
            l("p", {
              children: [
                "\xA9 ",
                e,
                " Future Physicians. All rights reserved.",
              ],
            }),
            i("p", {
              children:
                "Opportunity details can change. Always review the official source before applying.",
            }),
          ],
        }),
      ],
    }),
  });
}
const r2 = React;
var MP = () => () => {};
const DP = () => location.pathname;
function n2() {
  return (0, r2.useSyncExternalStore)(MP, DP, () => "");
}
function br({ href: e, ...t }) {
  let a = n2(),
    o = a === e,
    r = a?.startsWith(e + "/");
  return i(B, {
    ...t,
    href: e,
    "aria-current": o ? "page" : r ? "location" : void 0,
  });
}
const Ii = React;
var OP =
  "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-brand-navy transition hover:bg-blue-surface hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
var PP = [
  {
    description: "Browse verified healthcare experiences.",
    href: "/opportunities",
    label: "Opportunities",
  },
  {
    href: "/programs",
    label: "Programs",
    description: "Compare chapters, events and FP internships.",
  },
  {
    description: "Visit our seminar archive.",
    href: "/events",
    label: "Events",
  },
  {
    href: "/impact",
    label: "Our impact",
    description: "See the reach of our programs.",
  },
  {
    href: "/contact",
    label: "Contact & help",
    description: "Find the right team for your question.",
  },
];
function i2() {
  let [e, t] = (0, Ii.useState)(!1),
    a = (0, Ii.useRef)(null),
    o = (0, Ii.useRef)(null);
  return (
    (0, Ii.useEffect)(() => {
      if (!e) return;
      function r(s) {
        s.key === "Escape" && (s.preventDefault(), t(!1), o.current?.focus());
      }
      function n(s) {
        s.target instanceof Node && !a.current?.contains(s.target) && t(!1);
      }
      return (
        document.addEventListener("keydown", r),
        document.addEventListener("pointerdown", n),
        () => {
          (document.removeEventListener("keydown", r),
            document.removeEventListener("pointerdown", n));
        }
      );
    }, [e]),
    l("div", {
      className: "relative",
      ref: a,
      onBlur: (r) => {
        r.currentTarget.contains(r.relatedTarget) || t(!1);
      },
      children: [
        l("button", {
          "aria-controls": "desktop-explore-links",
          "aria-expanded": e,
          className: OP,
          onClick: () => t((r) => !r),
          ref: o,
          type: "button",
          children: [
            "Explore",
            i($a, {
              "aria-hidden": "true",
              className: `ml-1 size-4 transition-transform ${e ? "rotate-180" : ""}`,
            }),
          ],
        }),
        i("div", {
          className: `absolute left-0 top-full max-h-[75svh] w-72 overflow-y-auto rounded-2xl border border-border bg-white p-2 shadow-xl shadow-brand-navy/10 ${e ? "visible translate-y-0 opacity-100" : "invisible translate-y-1 opacity-0"}`,
          id: "desktop-explore-links",
          children: PP.map((r) =>
            l(
              br,
              {
                className:
                  "block rounded-xl p-3 hover:bg-blue-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                href: r.href,
                onClick: () => t(!1),
                children: [
                  i("span", {
                    className: "block text-sm font-semibold text-brand-navy",
                    children: r.label,
                  }),
                  i("span", {
                    className:
                      "mt-1 block text-xs leading-5 text-muted-foreground",
                    children: r.description,
                  }),
                ],
              },
              r.href,
            ),
          ),
        }),
      ],
    })
  );
}
const l2 = React;
var s2 = "Future Physicians newsletter on Substack";
function fl({ className: e }) {
  return i("a", {
    "aria-label": s2,
    className: Se(
      "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-brand-navy bg-brand-navy shadow-sm transition hover:-translate-y-0.5 hover:border-primary hover:bg-brand-navy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      e,
    ),
    "data-social-link": "substack",
    href: q.links.newsletter,
    rel: "noopener noreferrer",
    target: "_blank",
    title: s2,
    children: i(ki, { className: "size-[22px]", platform: "substack" }),
  });
}
var BP = [
  { href: "/opportunities", label: "Opportunities" },
  { href: "/programs", label: "Programs" },
  { href: "/events", label: "Events" },
  { href: "/students", label: "For Students" },
  { href: "/partners", label: "Program partners" },
  { href: "/chapters", label: "Chapters" },
  { href: "/about", label: "About" },
  { href: "/impact", label: "Our impact" },
  { href: "/support", label: "Support Us" },
];
function u2({ accountAction: e, signedIn: t }) {
  let [a, o] = (0, l2.useState)(!1);
  function r(n) {
    let s = n.target;
    s instanceof Element && s.closest("a") && o(!1);
  }
  return l(it.Root, {
    onOpenChange: o,
    open: a,
    children: [
      i(it.Trigger, {
        "aria-label": "Open navigation menu",
        className:
          "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-transparent text-brand-navy transition hover:bg-blue-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring xl:hidden",
        children: i(ur, { "aria-hidden": "true", className: "size-5" }),
      }),
      l(it.Portal, {
        children: [
          i(it.Backdrop, {
            className:
              "fixed inset-0 z-50 bg-brand-navy/35 backdrop-blur-sm transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
          }),
          i(it.Viewport, {
            className:
              "fixed inset-0 z-50 flex min-h-0 justify-end pt-[max(0.5rem,env(safe-area-inset-top))] pr-[max(0.5rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] sm:pt-[max(1rem,env(safe-area-inset-top))] sm:pr-[max(1rem,env(safe-area-inset-right))] sm:pb-[max(1rem,env(safe-area-inset-bottom))] sm:pl-[max(1rem,env(safe-area-inset-left))]",
            children: l(it.Popup, {
              className:
                "flex h-full min-h-0 max-h-[100dvh] w-full max-w-sm flex-col rounded-2xl border border-white/70 bg-page p-4 text-brand-navy shadow-2xl transition duration-200 data-[ending-style]:translate-x-2 data-[ending-style]:opacity-0 data-[starting-style]:translate-x-2 data-[starting-style]:opacity-0 sm:p-5",
              children: [
                l("div", {
                  className:
                    "flex items-center justify-between gap-4 border-b border-border pb-3 sm:pb-4",
                  children: [
                    l("div", {
                      children: [
                        i(it.Title, {
                          className: "fp-display text-2xl",
                          children: "Future Physicians",
                        }),
                        i(it.Description, {
                          className: "mt-1 text-sm text-muted-foreground",
                          children: "Healthcare pathways",
                        }),
                      ],
                    }),
                    i(it.Close, {
                      "aria-label": "Close navigation menu",
                      className:
                        "inline-flex size-11 items-center justify-center rounded-xl border border-border text-brand-navy transition hover:bg-blue-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      children: i(nt, {
                        "aria-hidden": "true",
                        className: "size-5",
                      }),
                    }),
                  ],
                }),
                l("nav", {
                  "aria-label": "Mobile navigation",
                  className:
                    "mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain sm:mt-5",
                  onClick: r,
                  children: [
                    i("div", {
                      className: "grid gap-0.5",
                      children: BP.map((n) =>
                        i(
                          br,
                          {
                            className:
                              "flex min-h-11 items-center rounded-xl px-3 text-base font-semibold text-brand-navy transition hover:bg-blue-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            href: n.href,
                            children: n.label,
                          },
                          n.href,
                        ),
                      ),
                    }),
                    l("div", {
                      className:
                        "mt-5 grid grid-cols-2 gap-2 border-t border-border pt-5",
                      children: [
                        i(br, {
                          className:
                            "inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-3 text-sm font-semibold hover:bg-blue-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          href: "/faq",
                          children: "FAQ",
                        }),
                        i(br, {
                          className:
                            "inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-3 text-sm font-semibold hover:bg-blue-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          href: "/contact",
                          children: "Contact",
                        }),
                      ],
                    }),
                  ],
                }),
                l("div", {
                  className:
                    "mt-4 grid gap-3 border-t border-border pt-4 sm:mt-5 sm:pt-5",
                  children: [
                    t
                      ? null
                      : i(br, {
                          className:
                            "inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold hover:bg-blue-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          href: "/sign-in",
                          children: "Sign In",
                        }),
                    e,
                    i(fl, { className: "justify-self-center" }),
                  ],
                }),
              ],
            }),
          }),
        ],
      }),
    ],
  });
}
var zP = [
  { href: "/students", label: "Students" },
  { href: "/partners", label: "Program partners" },
  { href: "/chapters", label: "Chapters" },
  { href: "/about", label: "About" },
  { href: "/support", label: "Support us" },
];
var Cb =
  "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-brand-navy transition hover:bg-blue-surface hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
function FP(e) {
  let t = Mp({ role: e });
  return {
    account: {
      href: t.href,
      label: e ? "Dashboard" : t.label,
      ...(t.prefetch === !1 ? { prefetch: !1 } : {}),
    },
    showSignIn: e === null,
  };
}
function c2({ role: e }) {
  let t = FP(e),
    a = l(B, {
      className: Se(je, "w-full"),
      href: t.account.href,
      prefetch: t.account.prefetch,
      children: [
        t.account.label,
        i(ge, { "aria-hidden": "true", className: "size-4" }),
      ],
    });
  return i("header", {
    className: "fp-mast",
    "data-mast": "",
    children: l("div", {
      className: "fp-mast-row",
      children: [
        i(Ut, {}),
        l("nav", {
          "aria-label": "Primary navigation",
          className: "hidden items-center xl:flex",
          children: [
            i(i2, {}),
            zP.map((o) =>
              i(br, { className: Cb, href: o.href, children: o.label }, o.href),
            ),
          ],
        }),
        l("div", {
          className: "fp-tools",
          children: [
            t.showSignIn
              ? i(B, {
                  className: Se(Cb, "hidden sm:inline-flex"),
                  href: "/sign-in",
                  prefetch: !1,
                  children: "Sign In",
                })
              : i(B, {
                  className: Se(Cb, "hidden sm:inline-flex"),
                  href: t.account.href,
                  prefetch: !1,
                  children: t.account.label,
                }),
            l(B, {
              href: "/opportunities",
              className: "fp-browse",
              children: [
                i("span", {
                  className: "fp-find",
                  children: "Find opportunities",
                }),
                i("span", { className: "fp-short", children: "Opportunities" }),
                i(ge, { "aria-hidden": "true", className: "size-4" }),
              ],
            }),
            i(u2, { accountAction: a, signedIn: !t.showSignIn }),
          ],
        }),
      ],
    }),
  });
}
const f2 = React;
var d2 = [
  ["opportunity-showcase", "/opportunities", "Browse opportunities"],
  ["how-it-works", "/students", "How to apply"],
  ["partner-inquiry", "/partners", "Offer a program"],
  ["homepage-faq", "/faq", "Read frequently asked questions"],
];
function p2() {
  return (
    (0, f2.useEffect)(() => {
      let e = () => {
        let t = d2.find(([a]) => location.hash === "#" + a);
        if (t) {
          let a = document.getElementById(t[0])?.querySelector("a");
          a && location.replace(a.href);
        }
      };
      return (
        e(),
        window.addEventListener("hashchange", e),
        () => window.removeEventListener("hashchange", e)
      );
    }, []),
    i(P.Fragment, {
      children: d2.map(([e, t, a]) =>
        i(
          "p",
          {
            id: e,
            className: "fp-legacy",
            children: l("a", { href: t, children: [a, " \u2192"] }),
          },
          e,
        ),
      ),
    })
  );
}
const Dp = React;
function m2({ children: e }) {
  let t = (0, Dp.useRef)(0);
  (0, Dp.useEffect)(() => {
    function o() {
      cancelAnimationFrame(t.current);
    }
    let r = [
      "pointerdown",
      "touchstart",
      "wheel",
      "keydown",
      "popstate",
      "pagehide",
    ];
    for (let n of r) window.addEventListener(n, o, { passive: !0 });
    return () => {
      o();
      for (let n of r) window.removeEventListener(n, o);
    };
  }, []);
  function a(o) {
    if (
      o.defaultPrevented ||
      o.button ||
      o.altKey ||
      o.ctrlKey ||
      o.shiftKey ||
      o.metaKey
    )
      return;
    let r = document.getElementById("campus");
    if (!r) return;
    (o.preventDefault(), cancelAnimationFrame(t.current));
    let n = matchMedia("(prefers-reduced-motion: reduce)"),
      s = window.scrollY;
    if (location.hash !== "#campus")
      try {
        history.pushState(null, "", "#campus");
      } catch {
        location.hash = "campus";
      }
    let u = performance.now(),
      c = document.querySelector("[data-mast]");
    function d(p) {
      let f = n.matches ? 1 : Math.max(0, Math.min(1, (p - u) / 790)),
        g = f * f * (3 - 2 * f),
        m = Math.max(
          0,
          scrollY + r.getBoundingClientRect().top - (c?.offsetHeight ?? 0) - 8,
        );
      (window.scrollTo({ top: s + (m - s) * g, behavior: "instant" }),
        f < 1
          ? (t.current = requestAnimationFrame(d))
          : document
              .getElementById("campus-title")
              ?.focus({ preventScroll: !0 }));
    }
    d(u);
  }
  return i("a", {
    className: "campus-link",
    href: "#campus",
    onClick: a,
    children: e,
  });
}
function h2() {
  return l("section", {
    className: "horizon",
    "aria-labelledby": "welcome",
    children: [
      l("div", {
        className: "vista",
        children: [
          l("picture", {
            children: [
              i("source", {
                media: "(max-width: 700px)",
                width: 1122,
                height: 1402,
                srcSet:
                  "/model/horizon-phone-sm.webp 544w, /model/horizon-phone.webp 900w",
                sizes: "100vw",
              }),
              i(ye, {
                alt: "A sunlit path connects a school to a hospital in the mountains.",
                width: "1881",
                height: "836",
                fetchPriority: "high",
                srcSet:
                  "/model/horizon-mid.webp 1152w, /model/horizon.webp 1881w",
                src: "/model/horizon.webp",
                sizes: "100vw",
              }),
            ],
          }),
          l("div", {
            className: "opening",
            children: [
              l("h1", {
                id: "welcome",
                children: [
                  "From classroom ",
                  i("em", { children: "to clinic." }),
                ],
              }),
              i("p", {
                children:
                  "Explore healthcare careers through internships, research and shadowing.",
              }),
              l(m2, {
                children: [
                  i(po, { "aria-hidden": "true", size: 18 }),
                  " Explore the campus",
                ],
              }),
            ],
          }),
        ],
      }),
      i("nav", {
        "aria-label": "Choose your path",
        className: "entrances wrap",
        children: Wk.map((e) =>
          l(
            "a",
            {
              href: e.href,
              className: "gate",
              children: [
                l("picture", {
                  children: [
                    i("source", {
                      media: "(max-width: 700px)",
                      srcSet: "/model/" + e.photo + "-strip.webp",
                    }),
                    i(ye, {
                      alt: "",
                      className: "photo " + e.photo,
                      width: 860,
                      height: 500,
                      src: "/model/" + e.photo + ".webp",
                      decoding: "async",
                    }),
                  ],
                }),
                l("span", {
                  className: "gate-text",
                  children: [
                    i("strong", { children: e.name }),
                    i("span", { children: e.action }),
                  ],
                }),
                i("span", {
                  className: "gate-arrow",
                  children: i(at, { "aria-hidden": "true", size: 21 }),
                }),
              ],
            },
            e.name,
          ),
        ),
      }),
    ],
  });
}
const va = React;
var qP = () => () => {};
var HP = () => !0;
var UP = () => !1;
function g2(e, t) {
  if (typeof window > "u") return 0;
  try {
    let a = Number(window.sessionStorage.getItem(e));
    return Number.isInteger(a) && a >= 0 && a < t ? a : 0;
  } catch {
    return 0;
  }
}
function wb(e, t) {
  try {
    window.sessionStorage.setItem(e, String(t));
  } catch {}
}
function Op(e, t) {
  let a = (0, va.useSyncExternalStore)(qP, HP, UP),
    o = "fp.model." + e,
    r = t.length,
    [n, s] = (0, va.useState)(() => g2(o, r)),
    [u, c] = (0, va.useState)(() => e === "campus" && !!g2(o + ".list", 2)),
    [d, p] = (0, va.useState)(!1),
    [f, g] = (0, va.useState)(null),
    m = (0, va.useRef)(null),
    v = a ? n : 0,
    S = a && u,
    L = (0, va.useRef)({ x: -1, y: -1, moved: !1 }),
    y = (0, va.useRef)(null),
    h = (0, va.useRef)(n);
  (0, va.useEffect)(() => {
    let I = m.current;
    function D(T) {
      if (T.pointerType === "touch") return;
      let F = L.current;
      L.current = {
        x: T.clientX,
        y: T.clientY,
        moved: T.clientX !== F.x || T.clientY !== F.y,
      };
    }
    document.addEventListener("pointermove", D, !0);
    let k =
      typeof IntersectionObserver > "u"
        ? null
        : new IntersectionObserver(
            ([T]) => {
              T.isIntersecting && (p(!0), k?.disconnect());
            },
            { threshold: 0.08 },
          );
    I && k?.observe(I);
    function A() {
      let T = window.location.hash,
        F = t.findIndex(
          (U) => T === "#" + (e === "programs" ? "program" : e) + "-" + U.id,
        );
      F < 0 || (s(F), (h.current = F), wb(o, F));
    }
    return (
      A(),
      window.addEventListener("hashchange", A),
      () => {
        (document.removeEventListener("pointermove", D, !0),
          window.removeEventListener("hashchange", A),
          k?.disconnect());
      }
    );
  }, [e, t, o]);
  function b(I) {
    (g(null), I !== h.current && ((h.current = I), s(I), wb(o, I)));
  }
  function x(I, D) {
    if (!(D.pointerType === "touch" || !L.current.moved)) {
      if (e === "programs") {
        let k = y.current,
          A = D.clientX,
          T = D.clientY,
          F = !1;
        if (k && (k.along || I === h.current)) {
          let _ = m.current
            ?.querySelector(".program-story:not([hidden]) a")
            ?.getBoundingClientRect();
          if (_) {
            let Q = A - k.x,
              me = T - k.y,
              Pe = _.left + _.width / 2 - A,
              G = _.top + _.height / 2 - T,
              se = Q * Pe + me * G > 0,
              ct = Math.abs(Q * G - me * Pe);
            F =
              se &&
              Math.abs(Q) < 90 &&
              Math.abs(me) < 90 &&
              ct <=
                Math.abs(Q) * (_.height / 2 + 5) +
                  Math.abs(me) * (_.width / 2 + 5);
          }
        }
        if (((y.current = { x: A, y: T, along: F }), F && I !== h.current))
          return;
      }
      I !== h.current && b(I);
    }
  }
  function C(I, D) {
    if (I.altKey || I.metaKey || I.ctrlKey) return;
    let k = I.currentTarget.parentElement;
    if (!k) return;
    if (I.key === "Escape") {
      g(D);
      return;
    }
    if (I.key === " " && I.currentTarget.tagName === "A") {
      (I.preventDefault(), b(D));
      return;
    }
    let A = k.dataset.group === "grid" ? 2 : 1,
      T = {
        ArrowLeft: D - 1,
        ArrowRight: D + 1,
        ArrowDown: D + A,
        ArrowUp: D - A,
        Home: 0,
        End: r - 1,
      };
    if (!Object.hasOwn(T, I.key)) return;
    I.preventDefault();
    let F = (T[I.key] + r) % r;
    k.querySelector('[data-target="' + F + '"]')?.focus({ preventScroll: !0 });
  }
  function E(I, D = !1) {
    return {
      "data-target": I,
      "data-current-choice": v === I ? "" : void 0,
      "data-dismiss": f === I ? "" : void 0,
      "aria-current": D ? void 0 : v === I,
      "aria-pressed": D ? v === I : void 0,
      onPointerMove: (k) => x(I, k),
      onPointerLeave: (k) => {
        if (e !== "programs") return;
        let A = k.relatedTarget;
        (!(A instanceof Element) ||
          !m.current?.contains(A.closest("[data-target]"))) &&
          (y.current = null);
      },
      onFocus: () => b(I),
      onClick: () => b(I),
      onKeyDown: (k) => C(k, I),
    };
  }
  function R(I) {
    (c(I), e === "campus" && wb(o + ".list", Number(I)));
  }
  let w = S && e === "impact";
  return {
    index: v,
    expanded: S,
    setExpanded: R,
    target: E,
    step: (I) => b((v + r + I) % r),
    status: a && !w ? t[v].title + ", " + (v + 1) + " of " + r : "",
    entry: (I) => ({ "data-entry": I, hidden: a && !w && v !== I }),
    root: {
      ref: m,
      className: e + " exhibit" + (d ? " arrived" : ""),
      "data-all": w ? "" : void 0,
      "data-index": v,
      "data-ready": a ? "" : void 0,
    },
  };
}
var _P = [qt, Ru, Pu, ti];
var y2 = [Ft, oi, rn, Hu];
var v2 = (e) => (e + 1).toString().padStart(2, "0");
function x2({ title: e, scene: t }) {
  return l("div", {
    className: "pager interactive",
    children: [
      l("span", {
        className: "counter",
        "aria-hidden": "true",
        children: [
          i("span", { "data-current": !0, children: v2(t.index) }),
          " / 04",
        ],
      }),
      i("button", {
        className: "round",
        onClick: () => t.step(-1),
        type: "button",
        "aria-label": "Previous " + e,
        children: i(Jn, { "aria-hidden": "true", size: 20 }),
      }),
      i("button", {
        className: "round",
        onClick: () => t.step(1),
        type: "button",
        "aria-label": "Next " + e,
        children: i($n, { "aria-hidden": "true", size: 20 }),
      }),
    ],
  });
}
function b2({ scene: e, list: t = !1 }) {
  return i("div", {
    role: "group",
    "aria-label": t ? "Campus locations in list view" : "Campus buildings",
    className: t ? "building-list interactive" : "buildings",
    "data-group": "grid",
    hidden: t && !e.expanded,
    children: Rp.map((a, o) => {
      let r = _P[o];
      return l(
        "a",
        {
          href: a.href,
          "aria-label": a.name + " \u2014 " + a.title + " \xB7 " + a.action,
          ...e.target(o),
          "aria-controls": "destination",
          className: "building " + a.id,
          children: [
            l("span", {
              className: "label",
              children: [
                i(r, { size: 18, "aria-hidden": "true" }),
                l("span", {
                  children: [a.name, t && i("small", { children: a.title })],
                }),
                t &&
                  i(rt, {
                    className: "list-check",
                    size: 17,
                    "aria-hidden": "true",
                  }),
              ],
            }),
            !t && i("i", { "aria-hidden": "true" }),
          ],
        },
        a.id,
      );
    }),
  });
}
function GP() {
  return l("svg", {
    className: "pathways",
    viewBox: "0 0 720 480",
    "aria-hidden": "true",
    fill: "none",
    children: [
      l("g", {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        children: [
          i("path", {
            "data-route": "0",
            d: "M316 264 C280 251 237 255 224 230 L222 221",
            pathLength: 100,
          }),
          i("path", {
            "data-route": "1",
            d: "M405 263 C448 250 485 258 505 230 L512 220",
            pathLength: 100,
          }),
          i("path", {
            "data-route": "2",
            d: "M359 294 V383 C359 406 309 412 259 412 C218 412 179 411 184 390",
            pathLength: 100,
          }),
          i("path", {
            "data-route": "3",
            d: "M359 294 V382 C360 407 420 412 460 412 C499 412 534 406 536 382 L536 367",
            pathLength: 100,
          }),
        ],
      }),
      i("ellipse", {
        cx: "360",
        cy: "271",
        rx: "23",
        ry: "7",
        className: "fountain",
      }),
    ],
  });
}
function S2() {
  let e = Op("campus", Rp);
  return i("section", {
    id: "campus",
    ...e.root,
    "aria-labelledby": "campus-title",
    children: l("div", {
      className: "wrap",
      children: [
        l("div", {
          className: "campus-heading",
          children: [
            l("div", {
              children: [
                l("h2", {
                  id: "campus-title",
                  tabIndex: -1,
                  children: ["Explore the ", i("em", { children: "campus." })],
                }),
                i("p", {
                  className: "intro interactive",
                  children: "Open a building or use the arrows to preview.",
                }),
              ],
            }),
            l("div", {
              className: "map-actions",
              children: [
                l("div", {
                  role: "group",
                  "aria-label": "Campus view",
                  className: "switcher interactive",
                  children: [
                    l("button", {
                      "data-mode": "map",
                      type: "button",
                      onClick: () => e.setExpanded(!1),
                      "aria-pressed": !e.expanded,
                      children: [
                        i(Du, { size: 17, "aria-hidden": "true" }),
                        "Map",
                      ],
                    }),
                    l("button", {
                      "data-mode": "list",
                      type: "button",
                      onClick: () => e.setExpanded(!0),
                      "aria-pressed": e.expanded,
                      children: [
                        i(Os, { size: 18, "aria-hidden": "true" }),
                        "List",
                      ],
                    }),
                  ],
                }),
                l("a", {
                  className: "text-link",
                  href: Me.directory,
                  children: ["Browse opportunities", i(hf, {})],
                }),
              ],
            }),
          ],
        }),
        l("div", {
          className: "campus-stage",
          children: [
            l("div", {
              className: "campus-surface",
              children: [
                l("div", {
                  className: "campus-art",
                  hidden: e.expanded,
                  children: [
                    l("picture", {
                      children: [
                        i("source", {
                          media: "(max-width: 500px)",
                          srcSet: "/model/campus-sm.webp",
                        }),
                        i(ye, {
                          src: "/model/campus.webp",
                          sizes: "(max-width: 870px) 96vw, 58vw",
                          srcSet:
                            "/model/campus-sm.webp 720w, /model/campus.webp 1380w",
                          width: 1536,
                          height: 1024,
                          alt: "Model of a school, hospital, laboratory and community center around a fountain.",
                          loading: "lazy",
                          decoding: "async",
                        }),
                      ],
                    }),
                    i(GP, {}),
                    i(b2, { scene: e }),
                  ],
                }),
                i(b2, { scene: e, list: !0 }),
              ],
            }),
            l("div", {
              className: "destination",
              id: "destination",
              children: [
                i(x2, { scene: e, title: "campus location" }),
                i("div", {
                  className: "stack",
                  children: Rp.map((t, a) =>
                    l(
                      "article",
                      {
                        className: "entry destination-card",
                        ...e.entry(a),
                        children: [
                          i("div", {
                            className: "destination-art",
                            children: i(ye, {
                              src: "/model/" + t.photo + ".webp",
                              className: "photo",
                              alt: "",
                              loading: "lazy",
                              decoding: "async",
                              width: "580",
                              height: "284",
                            }),
                          }),
                          l("div", {
                            className: "destination-copy",
                            children: [
                              l("span", {
                                className: "place-key",
                                children: [
                                  i(eo, { size: 17, "aria-hidden": "true" }),
                                  t.name,
                                ],
                              }),
                              i("h3", { children: t.title }),
                              i("p", { children: t.copy }),
                              l("div", {
                                className: "place-links",
                                children: [
                                  i(Wg, {
                                    href: t.href,
                                    className: "light",
                                    children: t.action,
                                  }),
                                  l("a", {
                                    href: t.extraHref,
                                    className: "text-link",
                                    children: [
                                      t.extra,
                                      i(at, {
                                        size: 17,
                                        "aria-hidden": "true",
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      },
                      t.id,
                    ),
                  ),
                }),
              ],
            }),
          ],
        }),
        i("span", {
          className: "sr-only",
          role: "status",
          "aria-atomic": "true",
          children: e.status,
        }),
      ],
    }),
  });
}
function L2() {
  let e = Op("impact", bo);
  return l("section", {
    ...e.root,
    id: "impact",
    "aria-labelledby": "impact-title",
    children: [
      l("div", {
        className: "impact-lead wrap",
        children: [
          l("div", {
            className: "impact-title",
            children: [
              l("h2", {
                id: "impact-title",
                children: ["Our ", i("em", { children: "impact." })],
              }),
              l("button", {
                className: "all-data interactive",
                type: "button",
                "aria-expanded": e.expanded,
                onClick: () => e.setExpanded(!e.expanded),
                "aria-controls": "metrics",
                children: [
                  i(Os, { size: 18, "aria-hidden": "true" }),
                  i("span", { children: "All figures" }),
                  i(Au, { "aria-hidden": "true", size: 18 }),
                  i("span", { children: "Show mural" }),
                ],
              }),
            ],
          }),
          l("div", {
            className: "summary",
            children: [
              i("dl", {
                children: cl.map((t) =>
                  l(
                    "div",
                    {
                      children: [
                        i("dt", { children: t.label }),
                        i("dd", { children: t.value }),
                      ],
                    },
                    t.label,
                  ),
                ),
              }),
              i("p", {
                className: "fp-period",
                children: "FP team report \xB7 November 2026",
              }),
            ],
          }),
        ],
      }),
      l("div", {
        className: "mural fp-contours",
        hidden: e.expanded,
        children: [
          l("picture", {
            children: [
              i("source", {
                media: "(max-width: 500px)",
                srcSet: "/model/atelier/contours-sm.webp",
              }),
              i(ye, {
                fetchPriority: "low",
                width: 1902,
                height: 827,
                loading: "lazy",
                decoding: "async",
                sizes: "100vw",
                src: "/model/atelier/contours.webp",
                srcSet:
                  "/model/atelier/contours-sm.webp 860w, /model/atelier/contours.webp 1902w",
                alt: "A model river garden with a green glasshouse, red arched bridge, tiered amphitheater and striped lighthouse.",
              }),
            ],
          }),
          i("div", { className: "beacon", "aria-hidden": "true" }),
          i("div", { className: "glimmer", "aria-hidden": "true" }),
          i("div", {
            className: "landmarks",
            role: "group",
            "data-group": "line",
            "aria-label": "Explore impact by topic",
            children: bo.map((t, a) => {
              let o = y2[a];
              return l(
                "a",
                {
                  className: "landmark " + t.id,
                  href: t.href,
                  ...e.target(a),
                  "aria-controls": "impact-" + t.id,
                  "aria-label":
                    t.name +
                    " \u2014 " +
                    t.landmark +
                    " \xB7 " +
                    t.caption +
                    " \xB7 " +
                    t.action,
                  children: [
                    l("span", {
                      className: "landmark-label",
                      children: [
                        l("span", {
                          className: "marker-name",
                          children: [
                            i(o, { "aria-hidden": "true", size: 17 }),
                            t.name,
                            l("span", {
                              "aria-hidden": "true",
                              className: "marker-date",
                              children: [" ", "\xB7 ", t.captionDate],
                            }),
                          ],
                        }),
                        l("span", {
                          "aria-hidden": "true",
                          className: "quick-figure",
                          children: [
                            t.caption,
                            t.id === "funding" &&
                              i("small", {
                                children: "Documented or approved",
                              }),
                          ],
                        }),
                      ],
                    }),
                    i("i", { "aria-hidden": "true" }),
                  ],
                },
                t.id,
              );
            }),
          }),
        ],
      }),
      i("div", {
        id: "metrics",
        className: "wrap metric-report",
        children: i("div", {
          className: "stack",
          children: bo.map((t, a) => {
            let o = y2[a];
            return l(
              "article",
              {
                className: "entry metric-story",
                id: "impact-" + t.id,
                "aria-labelledby": "title-" + t.id,
                tabIndex: -1,
                ...e.entry(a),
                children: [
                  l("div", {
                    className: "story-id",
                    children: [
                      i(o, { size: 23, "aria-hidden": "true" }),
                      i("span", { children: t.period }),
                    ],
                  }),
                  i("h3", { id: "title-" + t.id, children: t.title }),
                  l("p", {
                    children: [
                      t.message[0],
                      t.message[1] && i("strong", { children: t.message[1] }),
                      t.message[2],
                    ],
                  }),
                  l("a", {
                    href: t.href,
                    className: "text-link",
                    children: [t.action, i(hf, {})],
                  }),
                ],
              },
              t.id,
            );
          }),
        }),
      }),
      i("span", {
        className: "sr-only",
        role: "status",
        "aria-atomic": "true",
        children: e.status,
      }),
    ],
  });
}
function C2() {
  let e = Op("programs", yr);
  return i("section", {
    ...e.root,
    id: "programs",
    "aria-labelledby": "programs-title",
    children: l("div", {
      className: "wrap",
      children: [
        yr.map((t) =>
          i(
            "span",
            {
              className: "program-anchor",
              "aria-hidden": "true",
              id: "program-" + t.id,
            },
            t.id,
          ),
        ),
        l("div", {
          className: "programs-heading",
          children: [
            l("h2", {
              id: "programs-title",
              children: ["Inside the ", i("em", { children: "programs." })],
            }),
            i("p", {
              className: "interactive",
              children:
                "Open a program from the desk or choose a name below for details.",
            }),
          ],
        }),
        l("div", {
          className: "spotlight",
          children: [
            l("div", {
              className: "studio",
              children: [
                l("picture", {
                  children: [
                    i("source", {
                      media: "(max-width: 500px)",
                      srcSet: "/model/studio-sm.webp",
                    }),
                    i(ye, {
                      fetchPriority: "low",
                      width: 1751,
                      height: 898,
                      alt: "On a sunlit desk, a microscope, stack of books, microphone and intern\u2019s clipboard.",
                      loading: "lazy",
                      decoding: "async",
                      src: "/model/studio.webp",
                      srcSet:
                        "/model/studio-sm.webp 830w, /model/studio.webp 1620w",
                      sizes: "(max-width: 970px) 100vw, 56vw",
                    }),
                  ],
                }),
                i("div", {
                  className: "objects",
                  "data-group": "line",
                  role: "group",
                  "aria-label": "Program objects",
                  children: yr.map((t, a) =>
                    l(
                      "a",
                      {
                        href: t.href,
                        className: "object " + t.id,
                        ...e.target(a),
                        "data-key": t.id,
                        "data-name": t.name,
                        "aria-label":
                          t.object + " \u2014 " + t.title + " \xB7 " + t.action,
                        "aria-controls": "program-info",
                        children: [
                          i("span", {
                            "aria-hidden": "true",
                            children: i(at, { size: 18 }),
                          }),
                          i("b", {
                            className: "object-hint",
                            "aria-hidden": "true",
                            children: t.action,
                          }),
                        ],
                      },
                      t.id,
                    ),
                  ),
                }),
              ],
            }),
            i("div", {
              className: "program-list interactive",
              role: "group",
              "data-group": "line",
              "aria-label": "Select a program for details",
              children: yr.map((t, a) =>
                l(
                  "button",
                  {
                    ...e.target(a, !0),
                    "aria-controls": "program-info",
                    type: "button",
                    children: [
                      i("span", { "aria-hidden": "true", children: v2(a) }),
                      t.name,
                    ],
                  },
                  t.id,
                ),
              ),
            }),
            l("div", {
              className: "spot-details",
              id: "program-info",
              children: [
                i(x2, { scene: e, title: "program" }),
                i("div", {
                  className: "program-body",
                  children: i("div", {
                    className: "stack",
                    children: yr.map((t, a) =>
                      l(
                        "article",
                        {
                          className: "entry program-story",
                          ...e.entry(a),
                          children: [
                            i("div", {
                              className: "program-kind",
                              children: t.kind,
                            }),
                            i("h3", { children: t.title }),
                            i("p", { children: t.description }),
                            i(Wg, { href: t.href, children: t.action }),
                          ],
                        },
                        t.id,
                      ),
                    ),
                  }),
                }),
              ],
            }),
          ],
        }),
        i("span", {
          className: "sr-only",
          role: "status",
          "aria-atomic": "true",
          children: e.status,
        }),
      ],
    }),
  });
}
function kb() {
  return l("div", {
    className: "fp-home",
    children: [i(h2, {}), i(S2, {}), i(L2, {}), i(C2, {}), i(p2, {})],
  });
}
function vr({ name: e, eager: t = !1 }) {
  return i(ye, {
    className: "exp-art",
    src: "/model/experience/" + e + ".webp",
    loading: t ? "eager" : "lazy",
    decoding: "async",
    width: 720,
    height: 480,
    alt: "",
  });
}
function w2(e, t) {
  if (!t) return;
  let a = e.closest("section");
  requestAnimationFrame(() =>
    a?.querySelector(".exp-go")?.focus({ preventScroll: !0 }),
  );
}
function kn({ children: e }) {
  return i("noscript", {
    children: i("div", { className: "exp-still", children: e }),
  });
}
var Ib = [
  {
    title: "Apply on FP",
    art: "guide",
    what: "Prepare a profile",
    text: "Sign in to FP and open the listing. Check your profile, attach only the requested materials and review your answers before submitting. Track the status in Applications.",
  },
  {
    title: "Apply on the program\u2019s site",
    art: "service",
    what: "Visit the official portal",
    text: "Check the provider\u2019s current eligibility rules and deadline. Apply on its website, then add the external application to your FP tracker yourself.",
  },
  {
    title: "Follow email instructions",
    art: "letter",
    what: "Check the address",
    text: "Confirm the official address, required documents and deadline in the listing. Follow the host\u2019s instructions, then record the application in your tracker.",
  },
];
function k2() {
  let { index: e, choice: t } = _e();
  return l("section", {
    className: "exp exp-guide",
    id: "application-guide",
    "aria-labelledby": "exp-guide-title",
    children: [
      l("div", {
        className: "exp-inner exp-split",
        children: [
          l("div", {
            children: [
              i("p", { className: "exp-tag", children: "Application guide" }),
              l("h2", {
                id: "exp-guide-title",
                children: ["Where do I ", i("em", { children: "apply?" })],
              }),
              i("p", {
                className: "exp-prose",
                children:
                  "Look for the application method on the listing. Choose it here to see what to do next.",
              }),
              i("div", {
                className: "exp-methods",
                role: "group",
                "aria-label": "Application method",
                children: Ib.map(({ title: a, art: o }, r) =>
                  l(
                    "button",
                    {
                      type: "button",
                      ...t(r, "method-note"),
                      children: [
                        i(vr, { name: o }),
                        i("span", { children: a }),
                        i("span", {
                          className: "exp-method-dot",
                          "aria-hidden": !0,
                          children:
                            e === r && i(rt, { size: 15, strokeWidth: 3 }),
                        }),
                      ],
                    },
                    a,
                  ),
                ),
              }),
            ],
          }),
          i("div", {
            className: "exp-booklet",
            children: i(Fe, {
              index: e,
              id: "method-note",
              children: Ib.map((a, o) =>
                l(
                  "div",
                  {
                    children: [
                      l("div", {
                        className: "exp-bookplate",
                        children: [
                          i(vr, { name: a.art }),
                          l("span", {
                            className: "exp-leaf-no",
                            "aria-hidden": "true",
                            children: ["0", o + 1, " / 03"],
                          }),
                        ],
                      }),
                      i("h3", { children: a.what }),
                      i("p", { children: a.text }),
                    ],
                  },
                  a.title,
                ),
              ),
            }),
          }),
          i(kn, {
            children: Ib.slice(1).map((a) =>
              l(
                "p",
                {
                  children: [
                    l("strong", { children: [a.title, "."] }),
                    " ",
                    a.text,
                  ],
                },
                a.title,
              ),
            ),
          }),
        ],
      }),
      l("p", {
        className: "exp-inner exp-trust",
        children: [
          i("strong", { children: "What does verified mean?" }),
          " FP reviews sources, deadlines, eligibility and application instructions. Hosts make the final decisions. Verification doesn\u2019t guarantee quality or placement.",
        ],
      }),
    ],
  });
}
var WP = {
  clinical: [760, 570, 400],
  research: [760, 570, 400],
  "service-day": [760, 570, 400],
  greenhouse: [1130, 753, 630],
  "chapter-book": [1320, 880, 740],
  welcome: [940, 470, 512],
  almanac: [2061, 763, 950],
};
function In({ name: e, sizes: t, alt: a = "", eager: o = !1 }) {
  let [r, n, s] = WP[e],
    u = "/model/garden/" + e;
  return i(ye, {
    className: "gd-art",
    width: r,
    height: n,
    alt: a,
    src: u + ".webp",
    srcSet: u + "-sm.webp " + s + "w, " + u + ".webp " + r + "w",
    sizes: t,
    loading: o ? "eager" : "lazy",
    decoding: "async",
  });
}
function Mt({ name: e }) {
  return i(ye, {
    className: "gd-object",
    src: "/model/" + e + ".webp",
    loading: "lazy",
    decoding: "async",
    alt: "",
    width: 300,
    height: 270,
  });
}
function xe({ href: e, children: t, primary: a = !1, external: o = !1 }) {
  return l("a", {
    className: a ? "gd-go" : "gd-link",
    href: e,
    target: o ? "_blank" : void 0,
    rel: o ? "noopener noreferrer" : void 0,
    children: [t, i(o ? at : ge, { "aria-hidden": !0, size: 17 })],
  });
}
var YP = {
  crossing: [1190, 397, 680],
  pavilion: [1600, 603, 805],
  portfolio: [968, 645, 583],
  postbox: [760, 570, 446],
  junction: [1430, 667, 740],
  notice: [890, 593, 500],
  "review-table": [890, 593, 500],
  induction: [890, 593, 500],
};
function io({ name: e, sizes: t, alt: a = "", eager: o = !1 }) {
  let [r, n, s] = YP[e],
    u = "/model/atelier/" + e;
  return i(ye, {
    className: "at-model at-" + e,
    src: u + ".webp",
    srcSet: u + "-sm.webp " + s + "w, " + u + ".webp " + r + "w",
    alt: a,
    sizes: t,
    width: r,
    height: n,
    loading: o ? "eager" : "lazy",
    decoding: "async",
  });
}
var Nb = [
  [
    "Interests",
    "Education and interests",
    "Start with what you\u2019re studying and which areas of healthcare you\u2019d like to explore.",
  ],
  [
    "Schedule",
    "Location and availability",
    "Save where and when you\u2019re available. Check each program\u2019s schedule before you apply.",
  ],
  [
    "Documents",
    "Application materials",
    "Check which documents the host requests. Choose what to include with that application.",
  ],
];
var jP = [
  [
    "school",
    "/chapters",
    "Join or start a chapter",
    "Plan activities with other students at your school.",
  ],
  [
    "stage",
    "/events",
    "Learn from speakers",
    "Watch the last seminar or check for upcoming events.",
  ],
];
function I2() {
  let { index: e, choice: t } = _e();
  return i("section", {
    className: "gd gd-space at-kit",
    id: "application-kit",
    "aria-labelledby": "kit-title",
    children: l("div", {
      className: "gd-wrap at-kit-spread",
      children: [
        l("div", {
          className: "at-kit-intro",
          children: [
            l("p", {
              className: "gd-label",
              children: [
                i(zu, { size: 17, "aria-hidden": !0 }),
                "Student profile",
              ],
            }),
            l("h2", {
              id: "kit-title",
              children: [
                "Keep your materials ",
                i("em", { children: "together." }),
              ],
            }),
            i("p", {
              className: "gd-lead",
              children:
                "Save your education, interests, location and availability. Reuse the details and documents you choose to share when you apply.",
            }),
          ],
        }),
        l("div", {
          className: "at-binder",
          children: [
            l("div", {
              className: "at-cover",
              children: [
                i(io, {
                  name: "portfolio",
                  alt: "An illustrated folder with a notebook, a calendar, paper dividers and a padlock.",
                  sizes:
                    "(max-width:600px) 95vw, (max-width:850px) 510px, (max-width:1250px) 44vw, 522px",
                }),
                i("div", {
                  className: "at-pockets at-js",
                  role: "group",
                  "aria-label": "Explore the application kit",
                  children: Nb.map(([a], o) =>
                    i(
                      "button",
                      {
                        type: "button",
                        ...t(o, "kit-guide"),
                        children: i("span", { children: a }),
                      },
                      a,
                    ),
                  ),
                }),
              ],
            }),
            i(Fe, {
              id: "kit-guide",
              className: "at-annotation at-js",
              index: e,
              children: Nb.map(([, a, o]) =>
                l(
                  "div",
                  {
                    children: [
                      i("h3", { children: a }),
                      i("p", { children: o }),
                    ],
                  },
                  a,
                ),
              ),
            }),
            i("noscript", {
              children: i("dl", {
                children: Nb.map(([, a, o]) =>
                  l(
                    "div",
                    {
                      children: [
                        i("dt", { children: a }),
                        i("dd", { children: o }),
                      ],
                    },
                    a,
                  ),
                ),
              }),
            }),
          ],
        }),
        l("div", {
          className: "at-private",
          children: [
            i(Ht, { size: 27, "aria-hidden": !0 }),
            l("div", {
              children: [
                i("h3", { children: "Your profile is private." }),
                i("p", {
                  children:
                    "A partner can see only the information they\u2019re authorized to use for a particular opportunity.",
                }),
                i(xe, {
                  href: "/privacy",
                  children: "How we handle your information",
                }),
              ],
            }),
          ],
        }),
        i("div", {
          className: "at-passes",
          children: jP.map(([a, o, r, n]) =>
            l(
              "a",
              {
                href: o,
                children: [
                  i("div", {
                    className: "at-pass-art",
                    children: i(Mt, { name: a }),
                  }),
                  l("div", {
                    children: [
                      l("h3", {
                        children: [r, i(ge, { "aria-hidden": !0, size: 18 })],
                      }),
                      i("p", { children: n }),
                    ],
                  }),
                ],
              },
              o,
            ),
          ),
        }),
      ],
    }),
  });
}
var KP = {
  "student-profile-eligibility": [
    "Profile",
    "bag",
    "Anyone age 13 or older interested in exploring a healthcare career or gaining experience can create a free student profile.",
  ],
  "recommendation-eligibility": [
    "Eligibility",
    "scope",
    "A recommendation is a starting point. Compare the host\u2019s age, location and experience requirements with your own before you apply.",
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
    "FP checks the organization and its source information before publication. Verification records this review. It doesn\u2019t endorse a program or guarantee quality or results.",
  ],
  "partner-data-access": [
    "Privacy",
    "experience/kit",
    "Access is limited to information authorized for your own opportunity and workflow. Student profiles stay private and partners have no unrestricted directory access.",
  ],
};
function Pp({ partner: e = !1 }) {
  let t = e ? Xk : Vk,
    a = e ? "partner-faq" : "student-faq";
  return i("section", {
    className: "gd gd-notes gd-space",
    id: a,
    "aria-labelledby": a + "-title",
    children: l("div", {
      className: "gd-wrap",
      children: [
        i("div", {
          className: "gd-cover",
          children: l("div", {
            children: [
              l("p", {
                className: "gd-label",
                children: [
                  i(Ft, { size: 18, "aria-hidden": !0 }),
                  e ? "Partner" : "Student",
                  " FAQ",
                ],
              }),
              l("h2", {
                id: a + "-title",
                children: [
                  "Questions from ",
                  i("em", { children: e ? "partners" : "students" }),
                ],
              }),
            ],
          }),
        }),
        i("div", {
          className: "gd-cards",
          children: t.map((o) => {
            let [r, n, s] = KP[o.id];
            return l(
              "article",
              {
                className: "gd-card",
                children: [
                  l("div", {
                    className: "gd-index-tab",
                    children: [i("span", { children: r }), i(Mt, { name: n })],
                  }),
                  i("h3", { children: o.question }),
                  i("p", { children: s }),
                  o.id === "partner-inquiry" &&
                    i(xe, {
                      href: q.contact.partnerships.href,
                      children: "Contact the outreach team",
                    }),
                ],
              },
              o.id,
            );
          }),
        }),
        i(xe, {
          href: "/faq",
          children: e
            ? "Read the full FAQ"
            : "Read all frequently asked questions",
        }),
      ],
    }),
  });
}
function Rb() {
  return l(P.Fragment, {
    children: [
      i(yt, {
        actions: l(P.Fragment, {
          children: [
            l(B, {
              className: je,
              href: "/opportunities",
              children: [
                "Explore opportunities",
                i(Oa, { "aria-hidden": "true", className: "size-4" }),
              ],
            }),
            i(Rc, {
              returnTo: "/dashboard/student/onboarding",
              variant: "secondary",
            }),
          ],
        }),
        art: "bag",
        eyebrow: "For students",
        title: l(P.Fragment, {
          children: ["Where do you want to ", i("em", { children: "start?" })],
        }),
        description:
          "Find healthcare opportunities, save your shortlist and track applications with a free student profile.",
        note: l(P.Fragment, {
          children: [
            i(B, {
              href: "/dashboard/student/discover",
              children: "Open Discover →",
            }),
          ],
        }),
      }),
      i(k2, {}),
      i(I2, {}),
      i(Pp, {}),
      i(bt, {
        actions: l(P.Fragment, {
          children: [
            i(B, {
              className: je,
              href: "/opportunities",
              children: "Browse opportunities",
            }),
            i(Rc, {
              variant: "secondary",
              returnTo: "/dashboard/student/onboarding",
            }),
          ],
        }),
        description:
          "Browse without signing in. A free student account lets you save listings and keep track of your next steps.",
        eyebrow: "Opportunity directory",
        title: "Ready to explore?",
      }),
    ],
  });
}
var Ab = [
  {
    name: "Clinical",
    art: "clinical",
    lead: "What can a student observe?",
    idea: "A clinic could invite students to shadow a clinician.",
    example:
      "Name the supervisor, the parts of a visit students may observe, and any consent, privacy or training requirements.",
  },
  {
    name: "Research",
    art: "research",
    lead: "What will students investigate?",
    idea: "A lab could offer a mentored literature review.",
    example:
      "Describe the research question, what students will produce, how often they\u2019ll meet a mentor and which skills they\u2019ll need.",
  },
  {
    name: "Service",
    art: "service-day",
    lead: "What does the community need?",
    idea: "A nonprofit could organize a supply drive.",
    example:
      "Explain the tasks on each shift, who supervises volunteers, what training is provided and how students can take part safely.",
  },
];
function M2() {
  let { index: e, choice: t } = _e();
  return i("section", {
    className: "gd gd-rooms gd-space",
    id: "steps",
    "aria-labelledby": "exp-host-head",
    children: l("div", {
      className: "gd-wrap",
      children: [
        l("div", {
          className: "gd-rooms-head",
          children: [
            l("div", {
              children: [
                i("p", {
                  className: "gd-label",
                  children: "Partner inquiries",
                }),
                l("h2", {
                  id: "exp-host-head",
                  children: [
                    "Tell us what ",
                    i("em", { children: "you offer." }),
                  ],
                }),
              ],
            }),
            i("p", {
              children:
                "Choose a program type to see what to include. Hospitals, clinics, schools, labs, universities and community or workforce programs can all contact FP for review.",
            }),
          ],
        }),
        l("div", {
          className: "gd-showcase",
          children: [
            i("div", {
              className: "gd-rooms-rail gd-switch",
              role: "group",
              "aria-label": "Choose a program focus",
              children: Ab.map((a, o) =>
                l(
                  "button",
                  {
                    type: "button",
                    ...t(o, "host-example"),
                    children: [
                      i(In, {
                        name: a.art,
                        sizes:
                          "(max-width: 680px) 30vw, (max-width: 1200px) 24vw, 290px",
                      }),
                      l("span", {
                        children: [
                          a.name,
                          i(rt, {
                            size: 15,
                            strokeWidth: 3,
                            "aria-hidden": !0,
                          }),
                        ],
                      }),
                    ],
                  },
                  a.name,
                ),
              ),
            }),
            l("article", {
              "data-preview-panel": !0,
              className: "gd-room-detail",
              children: [
                i(Fe, {
                  index: e,
                  id: "host-example",
                  className: "gd-switch",
                  children: Ab.map((a) =>
                    l(
                      "div",
                      {
                        className: "gd-room-copy",
                        children: [
                          l("div", {
                            children: [
                              l("p", {
                                className: "gd-label",
                                children: ["Program \xB7 ", a.name],
                              }),
                              i("h3", { children: a.lead }),
                            ],
                          }),
                          l("p", {
                            children: [
                              i("strong", { children: a.idea }),
                              " ",
                              a.example,
                            ],
                          }),
                        ],
                      },
                      a.name,
                    ),
                  ),
                }),
                i("noscript", {
                  children: Ab.map((a) =>
                    l(
                      "div",
                      {
                        className: "gd-room-copy",
                        children: [
                          l("h3", { children: [a.name, " \xB7 ", a.lead] }),
                          l("p", { children: [a.idea, " ", a.example] }),
                        ],
                      },
                      a.name,
                    ),
                  ),
                }),
              ],
            }),
          ],
        }),
        l("div", {
          className: "gd-brief",
          children: [
            l("div", {
              children: [
                i("p", {
                  children:
                    "Include your organization, location, dates, capacity, eligibility, deadline and application instructions.",
                }),
                i(xe, {
                  href: q.contact.partnerships.href,
                  children: "How to reach the partnerships team",
                }),
              ],
            }),
            l("a", {
              className: "gd-go",
              href: q.mailto.partnerships,
              children: [
                i(Yt, { size: 17, "aria-hidden": !0 }),
                l("span", {
                  children: [
                    "Email outreach",
                    i("small", { children: q.emails.partnerships }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
function D2() {
  return i("section", {
    className: "gd gd-space gd-share",
    id: "responsibilities",
    "aria-labelledby": "gd-host-title",
    children: l("div", {
      className: "gd-wrap",
      children: [
        i("p", { className: "gd-label", children: "Program responsibilities" }),
        l("h2", {
          id: "gd-host-title",
          children: ["Who does ", i("em", { children: "what?" })],
        }),
        l("div", {
          className: "gd-passage",
          children: [
            l("div", {
              className: "gd-crossing",
              "aria-hidden": !0,
              children: [
                i(Mt, { name: "hospital" }),
                l("svg", {
                  viewBox: "0 0 660 100",
                  preserveAspectRatio: "none",
                  fill: "none",
                  "aria-hidden": !0,
                  children: [
                    i("path", {
                      d: "M0 18C80 90 182 15 330 54C415 76 523 11 660 64",
                      stroke: "#d6ac6f",
                      strokeWidth: "12",
                    }),
                    i("path", {
                      d: "M0 18C80 90 182 15 330 54C415 76 523 11 660 64",
                      stroke: "#835529",
                      strokeDasharray: "8 6",
                      strokeWidth: "2",
                    }),
                  ],
                }),
                i(Mt, { name: "bridge" }),
                i(Mt, { name: "school" }),
              ],
            }),
            l("div", {
              className: "gd-sides",
              children: [
                l("article", {
                  children: [
                    i("h3", { children: "Your team" }),
                    i("p", {
                      children:
                        "Set eligibility, supervision and safety requirements. Decide whom to accept and keep students informed of changes.",
                    }),
                    i("p", {
                      children:
                        "Track applications, offers and confirmed placements separately. An offer alone doesn\u2019t confirm a placement.",
                    }),
                  ],
                }),
                l("article", {
                  children: [
                    i("h3", { children: "Future Physicians" }),
                    i("p", {
                      children:
                        "We review your organization and proposal before approving access. We check the source, eligibility, deadline and application process before publishing.",
                    }),
                    i("p", {
                      children:
                        "An inquiry doesn\u2019t guarantee publication, applicant numbers, interviews or placements.",
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        l("div", {
          className: "gd-shared",
          children: [
            i(Ht, { size: 23, "aria-hidden": !0 }),
            l("p", {
              children: [
                i("strong", { children: "Student profiles stay private." }),
                " Partners can see only the information authorized for their own opportunity and workflow.",
              ],
            }),
            i(xe, {
              href: "/privacy",
              children: "How we handle student information",
            }),
          ],
        }),
      ],
    }),
  });
}
function Tb() {
  return l(P.Fragment, {
    children: [
      i(yt, {
        actions: l(P.Fragment, {
          children: [
            l(B, {
              className: je,
              href: q.contact.partnerships.href,
              children: [
                "Contact our outreach team",
                i(Yt, { "aria-hidden": "true", className: "size-4" }),
              ],
            }),
            i(B, {
              className: de,
              href: "/sign-in?redirect_url=%2Fdashboard%2Fpartner",
              children: "Partner sign in",
            }),
          ],
        }),
        art: "hospital",
        eyebrow: "Program partners",
        title: l(P.Fragment, {
          children: ["Offer a ", i("em", { children: "student program." })],
        }),
        description:
          "Host a research, service or clinical experience. Tell our outreach team who it\u2019s for and how students can apply.",
        note: l(P.Fragment, {
          children: [
            i(B, { href: "/support", children: "Explore sponsorship \u2192" }),
          ],
        }),
      }),
      i(M2, {}),
      i(D2, {}),
      i(Pp, { partner: !0 }),
      i(bt, {
        actions: l(P.Fragment, {
          children: [
            l(B, {
              className: de,
              href: q.contact.partnerships.href,
              children: [
                "Contact our outreach team",
                i(Yt, { "aria-hidden": "true", className: "size-4" }),
              ],
            }),
            i(B, {
              className:
                "inline-flex min-h-11 items-center rounded-md px-2 text-sm font-semibold text-blue-100 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy",
              href: "/sign-in?redirect_url=%2Fdashboard%2Fpartner",
              children: "Already approved? Sign in",
            }),
          ],
        }),
        description:
          "Include your organization, the experience you offer, who can apply and the dates you have in mind.",
        eyebrow: "Partnership inquiries",
        title: "Tell us about your program.",
      }),
    ],
  });
}
var Mb = [
  {
    name: "Research",
    title: "Find a lab together.",
    text: "Bring a research listing to a meeting. Compare what the team studies, who can apply and when applications close.",
    href: Me.research,
    action: "Browse research",
  },
  {
    name: "Service",
    title: "Plan a supply drive.",
    text: "Ask a community group what it needs. Check volunteer age limits, supervision and school approval before collecting supplies.",
    href: Me.volunteering,
    action: "Explore volunteer roles",
  },
  {
    name: "Speakers",
    title: "Ask about a day in medicine.",
    text: "Watch part of a past seminar. Collect questions and invite a local clinician to talk about their work.",
    href: Me.seminar,
    action: "Watch the seminar recap",
  },
  {
    name: "Workshop",
    title: "Practice an application.",
    text: "Choose an open opportunity as a group. Make a checklist of the host\u2019s requirements without sharing anyone\u2019s private documents.",
    href: "/opportunities",
    action: "Browse opportunities",
  },
];
function B2() {
  let { choice: e, index: t } = _e(),
    a = Mb.map((o) =>
      l(
        "article",
        {
          children: [
            i("h2", { children: o.title }),
            i("p", { children: o.text }),
            i(xe, { href: o.href, children: o.action }),
          ],
        },
        o.name,
      ),
    );
  return i("section", {
    className: "gd gd-life",
    id: "chapter-life",
    "aria-labelledby": "chapter-title",
    children: l("div", {
      className: "gd-wrap gd-book",
      children: [
        l("div", {
          className: "gd-book-head",
          children: [
            l("p", {
              className: "gd-label",
              children: [
                i(Ft, { size: 18, "aria-hidden": !0 }),
                "Life in a chapter",
              ],
            }),
            l("h1", {
              id: "chapter-title",
              children: [
                "Explore medicine ",
                i("em", { children: "together." }),
              ],
            }),
            i("p", {
              className: "gd-lead",
              children:
                "Find classmates who share your interest in healthcare. Ask about a group at your school or apply to start one.",
            }),
            l("div", {
              className: "gd-actions",
              children: [
                i(xe, {
                  href: q.contact.generalSupport.href,
                  primary: !0,
                  children: "Ask about joining",
                }),
                i(xe, {
                  href: q.links.chapterApplication,
                  external: !0,
                  children: "Start a chapter",
                }),
              ],
            }),
            i("p", {
              className: "gd-note",
              children: "FP reviews new chapter requests through Google Forms.",
            }),
          ],
        }),
        l("div", {
          className: "gd-pop-up",
          children: [
            l("div", {
              className: "gd-book-model",
              children: [
                i(In, {
                  name: "chapter-book",
                  sizes:
                    "(max-width: 879px) 96vw, (max-width: 1400px) 53vw, 712px",
                  eager: !0,
                  alt: "An open book with a microscope, a service booth, a speaker\u2019s stage and a workshop table connected by garden paths.",
                }),
                i("div", {
                  role: "group",
                  className: "gd-switch gd-stops",
                  "aria-label": "Explore the chapter model",
                  children: Mb.map((o, r) =>
                    i(
                      "button",
                      {
                        type: "button",
                        ...e(r, "gd-reader"),
                        "aria-label": "Stop " + (r + 1) + " \xB7 " + o.name,
                        children: i("span", { children: r + 1 }),
                      },
                      o.name,
                    ),
                  ),
                }),
              ],
            }),
            i("div", {
              className: "gd-switch gd-tabs",
              role: "group",
              "aria-label": "Chapter activities",
              children: Mb.map((o, r) =>
                l(
                  "button",
                  {
                    type: "button",
                    ...e(r, "gd-reader"),
                    children: [
                      i("span", { "aria-hidden": !0, children: r + 1 }),
                      o.name,
                    ],
                  },
                  o.name,
                ),
              ),
            }),
          ],
        }),
        l("div", {
          id: "gd-reader",
          className: "gd-reader",
          "data-preview-panel": !0,
          children: [
            i("p", { className: "gd-label", children: "Meeting ideas" }),
            i(Fe, { className: "gd-switch", index: t, children: a }),
            i("noscript", { children: a }),
          ],
        }),
        l("div", {
          className: "gd-qualify",
          children: [
            i("p", {
              className: "gd-note",
              children:
                "Activities vary by school. Approval doesn\u2019t guarantee funding, hospital access or a placement.",
            }),
            l("a", {
              className: "gd-link",
              href: "#chapter-steps",
              children: [
                "How to start a chapter ",
                i(pa, { size: 17, "aria-hidden": !0 }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
var Ac = [
  {
    name: "Plan",
    icon: Ao,
    title: "Find your founding team.",
    note: "Check your school\u2019s rules. Find classmates who can lead with you, decide how to welcome members and sketch a first activity.",
    step: "Prepare the proposal",
    alt: "Blueprints, a notebook and a pencil on the foundation.",
  },
  {
    name: "Apply",
    icon: ei,
    title: "Share your proposal.",
    note: "Introduce your school and leadership team in the official Google Form. Explain your plans and who will supervise activities.",
    step: "See how review works",
    alt: "Two classroom walls, arched windows and a chalkboard.",
  },
  {
    name: "Review",
    icon: Su,
    title: "Wait for approval.",
    note: "Talk through responsibilities with FP and follow your school\u2019s requirements. Wait for approval before announcing a chapter or representing FP.",
    step: "Plan a first meeting",
    alt: "A table and chairs added to the classroom.",
  },
  {
    name: "Launch",
    icon: ri,
    title: "Bring students together.",
    note: "After approval, share accurate opportunities and plan activities your group can manage. Tell FP when leadership or contact details change.",
    step: "Choose a meeting idea",
    alt: "A completed meeting room with books, a microscope and plants.",
  },
];
function z2() {
  let { index: e, show: t, choice: a } = _e(),
    o = Ac[e];
  return i("section", {
    className: "exp exp-build",
    "aria-labelledby": "exp-build-title",
    id: "chapter-steps",
    children: l("div", {
      className: "exp-inner",
      children: [
        l("div", {
          className: "exp-build-title",
          children: [
            i("p", { className: "exp-tag", children: "Chapter guide" }),
            l("h2", {
              id: "exp-build-title",
              children: ["How to start ", i("em", { children: "a chapter." })],
            }),
          ],
        }),
        l("div", {
          className: "exp-room",
          "aria-hidden": "true",
          children: [
            i("div", { className: "exp-room-light" }),
            i("div", {
              className: "exp-drawing",
              children: i(vr, { name: "room-4" }),
            }),
            Ac.map((r, n) =>
              i(
                "div",
                {
                  className: "exp-stage",
                  "data-active": n === e,
                  children: i(vr, { name: "room-" + (n + 1) }),
                },
                r.name,
              ),
            ),
            e === 0 &&
              i("span", {
                className: "exp-caption",
                children: "Your chapter starts here",
              }),
          ],
        }),
        l("div", {
          className: "exp-construction",
          children: [
            i("div", {
              role: "group",
              className: "exp-builder",
              "aria-label": "Choose a chapter stage",
              children: Ac.map((r, n) =>
                l(
                  "button",
                  {
                    type: "button",
                    ...a(n, "room-note"),
                    children: [
                      i(r.icon, { size: 21, "aria-hidden": !0 }),
                      r.name,
                    ],
                  },
                  r.name,
                ),
              ),
            }),
            i(Fe, {
              className: "exp-blueprint",
              id: "room-note",
              index: e,
              children: Ac.map((r) =>
                l(
                  "div",
                  {
                    children: [
                      i("span", { className: "sr-only", children: r.alt }),
                      i("h3", { children: r.title }),
                      i("p", { children: r.note }),
                    ],
                  },
                  r.name,
                ),
              ),
            }),
            l("div", {
              className: "exp-choices",
              children: [
                e === 3
                  ? i("a", {
                      href: "#first-meeting",
                      className: "exp-go",
                      children: o.step,
                    })
                  : i("button", {
                      type: "button",
                      className: "exp-go",
                      onClick: (r) => {
                        (e === 2 && w2(r.currentTarget, r.detail === 0),
                          t(e + 1));
                      },
                      children: o.step,
                    }),
                i("a", {
                  href: q.links.chapterApplication,
                  rel: "noopener noreferrer",
                  target: "_blank",
                  className: "exp-txt",
                  children: "Open the registration form",
                }),
              ],
            }),
            l("details", {
              className: "exp-notes",
              children: [
                i("summary", { children: "Read all four stages" }),
                i("ol", {
                  children: Ac.map((r) =>
                    l(
                      "li",
                      {
                        children: [
                          i("strong", { children: r.title }),
                          " ",
                          r.note,
                        ],
                      },
                      r.name,
                    ),
                  ),
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
var Bp = [
  {
    label: "Compare listings",
    image: "guide",
    title: "Find a role you can pursue.",
    intro:
      "Pick two volunteer roles. Read the age requirements, deadlines and application instructions together.",
    items: [
      ["Open", "Choose two local listings and name the hosts."],
      ["Compare", "Which age rules, dates and travel requirements differ?"],
      [
        "Leave with",
        "One official source to check and a question for the host.",
      ],
    ],
    action: "Find volunteer roles",
    href: "/opportunities?type=VOLUNTEERING",
  },
  {
    label: "Meet a speaker",
    image: "mic",
    title: "Ask about a day in healthcare.",
    intro:
      "Invite a local healthcare professional to describe their work. Use the seminar recap to plan your questions.",
    items: [
      ["Open", "Collect one question from each member."],
      ["Ask", "What surprised you in your first year in this role?"],
      ["Leave with", "A thank-you note and one career to explore."],
    ],
    action: "Watch the seminar",
    href: "/events/" + oe.slug,
  },
  {
    label: "Plan a service day",
    image: "service",
    title: "Start with a community need.",
    intro:
      "Ask a community organization what help it needs. Confirm permission and supervision before making plans.",
    items: [
      ["Open", "Choose one organization to approach."],
      ["Ask", "What age limits, training and adult supervision apply?"],
      [
        "Leave with",
        "One person to contact the host and a date to report back.",
      ],
    ],
    action: "Explore service roles",
    href: "/opportunities?type=VOLUNTEERING",
  },
];
function F2() {
  let { index: e, choice: t } = _e(),
    a = Bp[e];
  return i("section", {
    className: "exp exp-meeting",
    id: "first-meeting",
    "aria-labelledby": "exp-meet-title",
    children: l("div", {
      className: "exp-inner",
      children: [
        l("div", {
          className: "exp-meet-menu",
          children: [
            i("p", { className: "exp-tag", children: "First meeting planner" }),
            l("h2", {
              id: "exp-meet-title",
              children: [
                "What will you ",
                i("em", { children: "do together?" }),
              ],
            }),
            i("p", {
              className: "exp-prose",
              children:
                "Explore three ideas for your chapter\u2019s first meeting.",
            }),
            i("div", {
              role: "group",
              "aria-label": "Choose a meeting activity",
              className: "exp-tray",
              children: Bp.map((o, r) =>
                l(
                  "button",
                  {
                    type: "button",
                    ...t(r, "exp-plan"),
                    children: [
                      l("span", {
                        children: [
                          i(vr, { name: o.image }),
                          e === r && i(rt, { size: 19, "aria-hidden": !0 }),
                        ],
                      }),
                      o.label,
                    ],
                  },
                  o.image,
                ),
              ),
            }),
          ],
        }),
        l("article", {
          className: "exp-plan",
          id: "exp-plan",
          children: [
            i(Fe, {
              index: e,
              children: Bp.map((o) =>
                l(
                  "div",
                  {
                    children: [
                      i("h3", { children: o.title }),
                      i("p", { children: o.intro }),
                      i("ul", {
                        children: o.items.map(([r, n]) =>
                          l(
                            "li",
                            {
                              children: [
                                i("strong", { children: r }),
                                " \xB7 ",
                                n,
                              ],
                            },
                            r,
                          ),
                        ),
                      }),
                    ],
                  },
                  o.label,
                ),
              ),
            }),
            l("a", {
              className: "exp-go",
              href: a.href,
              children: [a.action, " ", i(ge, { size: 17, "aria-hidden": !0 })],
            }),
          ],
        }),
        i("noscript", {
          children: Bp.slice(1).map((o) =>
            l(
              "p",
              {
                children: [
                  l("strong", { children: [o.label, "."] }),
                  " ",
                  o.intro,
                  " ",
                  o.items.map(([r, n]) =>
                    l(
                      "span",
                      { children: [i("b", { children: r }), " \xB7 ", n, " "] },
                      r,
                    ),
                  ),
                  i("a", { href: o.href, children: o.action }),
                ],
              },
              o.label,
            ),
          ),
        }),
        l("p", {
          className: "exp-support-note",
          children: [
            i("strong", { children: "For approved chapters" }),
            " \xB7 FP may offer guidance, communication materials and program updates. Funding, events and placements depend on availability and are never guaranteed.",
          ],
        }),
      ],
    }),
  });
}
function Db() {
  return l(P.Fragment, {
    children: [
      i(B2, {}),
      i(z2, {}),
      i(F2, {}),
      i(bt, {
        eyebrow: "School chapters",
        title: "Ready to share your plan?",
        description:
          "Send your proposal to FP for review. You\u2019ll complete the registration form in Google Forms.",
        actions: l("a", {
          className: de,
          href: q.links.chapterApplication,
          rel: "noopener noreferrer",
          target: "_blank",
          children: [
            "Open the chapter application ",
            i(ge, { size: 17, "aria-hidden": !0 }),
          ],
        }),
      }),
    ],
  });
}
const q2 = React;
function H2({ embed: e, title: t }) {
  let [a, o] = (0, q2.useState)(!1);
  return l(P.Fragment, {
    children: [
      i("div", {
        className: "fp-video",
        children: a
          ? i("iframe", {
              allow: "encrypted-media; picture-in-picture; web-share",
              allowFullScreen: !0,
              className: "size-full border-0",
              referrerPolicy: "strict-origin-when-cross-origin",
              src: e,
              title: t + " recording",
            })
          : l("button", {
              type: "button",
              onClick: () => o(!0),
              className: "fp-event-image",
              children: [
                i(ye, {
                  src: "/model/studio-sm.webp",
                  alt: "",
                  loading: "lazy",
                  width: 830,
                  height: 426,
                }),
                l("span", {
                  children: [
                    i(Da, { size: 40, "aria-hidden": "true" }),
                    "Load the YouTube player",
                  ],
                }),
              ],
            }),
      }),
      i("p", {
        className: "mt-3 text-sm leading-6 text-muted-foreground",
        children:
          "Loading this recording connects to YouTube\u2019s privacy-enhanced player. You control playback.",
      }),
    ],
  });
}
var zp = oe.metrics.filter((e) =>
  ["Registrations", "Peak viewers", "Watch minutes"].includes(e.label),
);
var U2 = new URL(q.links.seminarRecording).searchParams.get("v");
var Pb = U2 ? `https://www.youtube-nocookie.com/embed/${U2}?rel=0` : void 0;
var a3 = {
  "@context": "https://schema.org",
  "@type": "Event",
  name: oe.title,
  description: oe.description,
  startDate: oe.isoDate,
  endDate: oe.isoDate,
  url: `${q.url}/events/${oe.slug}`,
  organizer: { "@type": "Organization", name: q.name, url: q.url },
  subjectOf: {
    "@type": "VideoObject",
    name: `${oe.title} recording`,
    contentUrl: q.links.seminarRecording,
    embedUrl: Pb,
  },
};
function Bb() {
  return l(P.Fragment, {
    children: [
      i("script", {
        dangerouslySetInnerHTML: { __html: JSON.stringify(a3) },
        type: "application/ld+json",
      }),
      i(yt, {
        actions: l(P.Fragment, {
          children: [
            l("a", {
              className: je,
              href: q.links.seminarRecording,
              rel: "noopener noreferrer",
              target: "_blank",
              children: [
                "Watch on YouTube",
                i(Da, { "aria-hidden": "true", className: "size-4" }),
              ],
            }),
            i(B, {
              className: de,
              href: "/events",
              children: "View all events",
            }),
          ],
        }),
        description: oe.description,
        eyebrow: oe.status + " \xB7 " + oe.date,
        title: l(P.Fragment, {
          children: ["Global Healthcare ", i("em", { children: "Seminar" })],
        }),
      }),
      i(no, {
        children: l("div", {
          className: "grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:items-start",
          children: [
            l("div", {
              className:
                "rounded-3xl border border-border bg-blue-surface/55 p-6 sm:p-8",
              children: [
                i("span", {
                  className:
                    "inline-flex rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-teal-800",
                  children: "Completed event",
                }),
                l("div", {
                  className: "mt-6 flex items-start gap-3",
                  children: [
                    i(ot, {
                      "aria-hidden": "true",
                      className: "mt-0.5 size-5 shrink-0 text-primary",
                    }),
                    l("div", {
                      children: [
                        i("p", {
                          className:
                            "text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground",
                          children: "Date",
                        }),
                        i("p", {
                          className: "mt-1 font-semibold text-brand-navy",
                          children: i("time", {
                            dateTime: oe.isoDate,
                            children: oe.date,
                          }),
                        }),
                      ],
                    }),
                  ],
                }),
                l("div", {
                  className: "mt-6 flex items-start gap-3",
                  children: [
                    i(to, {
                      "aria-hidden": "true",
                      className: "mt-0.5 size-5 shrink-0 text-primary",
                    }),
                    l("div", {
                      children: [
                        i("p", {
                          className:
                            "text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground",
                          children: "Program focus",
                        }),
                        i("p", {
                          className: "mt-1 text-sm leading-6 text-brand-navy",
                          children: oe.description,
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
            l("div", {
              children: [
                Pb && i(H2, { title: oe.title, embed: Pb }),
                i("a", {
                  className: "fp-copy-link",
                  href: q.links.seminarRecording,
                  target: "_blank",
                  rel: "noreferrer",
                  children: "Open the recording on YouTube \u2197",
                }),
              ],
            }),
          ],
        }),
      }),
      l(no, {
        tone: "blue",
        children: [
          i(gr, {
            description:
              "The figures below are event metrics reported by Future Physicians for this completed seminar. Registration, peak viewing and total watch time are separate measures.",
            eyebrow: "Event recap",
            title: "The seminar in numbers",
          }),
          i("div", {
            className:
              "fp-seminar-counts mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
            children: zp.map((e) =>
              i(
                Gk,
                { definition: e.definition, label: e.label, value: e.value },
                e.label,
              ),
            ),
          }),
          l("p", {
            className: "mt-6 text-xs leading-5 text-muted-foreground",
            children: [
              "These event-specific figures are reported by Future Physicians as of",
              " ",
              i("time", {
                dateTime: oe.metricsAsOf.isoDate,
                children: oe.metricsAsOf.date,
              }),
              ". They are not organization-wide totals.",
            ],
          }),
        ],
      }),
      i(no, {
        children: l("div", {
          className: "mx-auto max-w-4xl",
          children: [
            i(gr, {
              description:
                "Future Physicians reports institutional recognition connected with this seminar from the organizations listed below.",
              title: "Institutional recognition",
            }),
            i("div", {
              className: "mt-7 grid gap-4 sm:grid-cols-2",
              children: oe.recognition.map((e) =>
                l(
                  "div",
                  {
                    className:
                      "rounded-2xl border border-border bg-white p-5 shadow-sm",
                    children: [
                      i("p", {
                        className: "text-sm font-semibold text-brand-navy",
                        children: e,
                      }),
                      i("p", {
                        className:
                          "mt-2 text-xs leading-5 text-muted-foreground",
                        children:
                          "Institutional recognition reported for this event",
                      }),
                    ],
                  },
                  e,
                ),
              ),
            }),
          ],
        }),
      }),
      i(bt, {
        actions: l(P.Fragment, {
          children: [
            l(B, {
              className: de,
              href: "/events",
              children: [
                "See future events",
                i(ge, { "aria-hidden": "true", className: "size-4" }),
              ],
            }),
            i(fl, {}),
          ],
        }),
        description:
          "Future event details will appear only after the schedule, audience, format, and registration route are confirmed.",
        eyebrow: "Keep learning",
        title: "Follow the next Future Physicians program.",
      }),
    ],
  });
}
var Fp = [
  {
    label: "Grant",
    image: "letter",
    title: "Share a funding opportunity.",
    details:
      "Include the grant guidelines, eligibility rules and the date you need a response.",
    topic: "Grant opportunity",
    body: `I\u2019d like to share a grant opportunity with Future Physicians.

Guidelines or link:
Eligibility:
Response date:`,
  },
  {
    label: "Sponsorship",
    image: "sponsor",
    title: "Sponsor a program or event.",
    details:
      "Tell us what you\u2019d like to support and when. A sponsorship is separate from hosting a student placement.",
    topic: "Program sponsorship",
    body: `I\u2019d like to discuss sponsorship with Future Physicians.

Program or event:
Timing:
Proposed support:`,
  },
  {
    label: "In-kind gift",
    image: "kit",
    title: "Offer time or materials.",
    details:
      "Describe the equipment, space, technology or expertise you could offer. Include the location and availability.",
    topic: "In-kind support",
    body: `I\u2019d like to offer an in-kind contribution to Future Physicians.

What I can offer:
Location:
Availability:`,
  },
];
function _2() {
  let { index: e, choice: t } = _e(),
    a = Fp[e],
    o =
      q.mailto.fundraising.split("?")[0] +
      "?subject=" +
      encodeURIComponent(a.topic + " for Future Physicians") +
      "&body=" +
      encodeURIComponent(a.body);
  return i("section", {
    className: "exp exp-mail",
    id: "ways-to-help",
    "aria-labelledby": "exp-mail-title",
    children: l("div", {
      className: "exp-inner",
      children: [
        l("article", {
          className: "exp-post",
          children: [
            l("div", {
              className: "exp-front",
              children: [
                l("p", {
                  className: "exp-tag",
                  children: [
                    i(ti, { size: 18, "aria-hidden": !0 }),
                    "Ways to help",
                  ],
                }),
                l("h2", {
                  id: "exp-mail-title",
                  children: [
                    "What would you ",
                    i("em", { children: "like to give?" }),
                  ],
                }),
                i("p", {
                  className: "exp-prose",
                  children: "Pick a stamp to prepare an email.",
                }),
                i("div", {
                  className: "exp-stamps",
                  role: "group",
                  "aria-label": "Type of support",
                  children: Fp.map((r, n) =>
                    l(
                      "button",
                      {
                        type: "button",
                        ...t(n, "exp-address"),
                        children: [
                          i("span", { children: i(vr, { name: r.image }) }),
                          r.label,
                        ],
                      },
                      r.image,
                    ),
                  ),
                }),
              ],
            }),
            l("div", {
              id: "exp-address",
              className: "exp-address",
              children: [
                l("div", {
                  className: "exp-to",
                  children: [
                    i("span", { children: "To" }),
                    i("strong", { children: "FP Fundraising" }),
                  ],
                }),
                i(Fe, {
                  index: e,
                  children: Fp.map((r) =>
                    l(
                      "div",
                      {
                        children: [
                          i("h3", { children: r.title }),
                          i("p", { children: r.details }),
                        ],
                      },
                      r.label,
                    ),
                  ),
                }),
                l("a", {
                  className: "exp-go",
                  href: o,
                  children: [
                    i(Yt, { "aria-hidden": !0, size: 17 }),
                    "Draft ",
                    e === 2 ? "an" : "a",
                    " ",
                    a.label.toLowerCase(),
                    " ",
                    "email",
                  ],
                }),
                i("p", {
                  className: "exp-disclose",
                  children: "Opens your email app. You decide when to send.",
                }),
                i(kn, {
                  children: Fp.slice(1).map((r) =>
                    l(
                      "p",
                      {
                        children: [
                          l("strong", { children: [r.label, "."] }),
                          " ",
                          r.details,
                        ],
                      },
                      r.image,
                    ),
                  ),
                }),
              ],
            }),
          ],
        }),
        l("div", {
          className: "exp-offer",
          children: [
            l("div", {
              children: [
                i("h3", { children: "Offering a program for students?" }),
                i("p", {
                  children:
                    "Ask outreach about hosting, teaching or providing a placement.",
                }),
              ],
            }),
            l("div", {
              children: [
                i("a", {
                  href: "/partners",
                  className: "exp-plain",
                  children: "Explore program partnerships",
                }),
                i("a", {
                  href: q.mailto.partnerships,
                  className: "exp-plain",
                  children: q.emails.partnerships,
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
function V2() {
  return l("div", {
    className: "gd-glass",
    children: [
      i("div", {
        className: "gd-house",
        children: i(In, {
          name: "greenhouse",
          sizes: "(max-width: 790px) 92vw, (max-width: 1300px) 46vw, 534px",
          eager: true,
        }),
      }),
      l("article", {
        className: "gd-ticket",
        children: [
          i("h2", { children: "Total revenue through HCB" }),
          i("div", {
            className: "gd-result",
            children: i("strong", { children: "$17,360.68" }),
          }),
          i("p", {
            className: "gd-verified",
            children: "As of December 14, 2026 · Central time",
          }),
        ],
      }),
    ],
  });
}
var Ub = [
  [
    "Research",
    "A first research experience.",
    "Help students discover research programs and check the requirements before applying.",
  ],
  [
    "Chapters",
    "A meeting at school.",
    "Equip a chapter with resources for peer workshops and service projects.",
  ],
  [
    "Events",
    "A conversation with a speaker.",
    "Help students hear from healthcare professionals and ask questions at an event.",
  ],
];
var l3 = [
  "Student programming",
  "Events",
  "Technology",
  "Chapter resources",
  "Opportunity development",
  "Outreach",
  "Participation support when applicable",
  "Program operations",
];
function X2() {
  let { index: e, choice: t } = _e();
  return i("section", {
    id: "grants",
    className: "gd gd-space at-grants",
    "aria-labelledby": "grants-title",
    children: l("div", {
      className: "gd-wrap",
      children: [
        l("div", {
          className: "at-intro",
          children: [
            l("div", {
              children: [
                l("p", {
                  className: "gd-label",
                  children: [
                    i(li, { size: 18, "aria-hidden": !0 }),
                    "Grants & sponsorship",
                  ],
                }),
                l("h2", {
                  id: "grants-title",
                  children: [
                    "Where your support ",
                    i("em", { children: "can help." }),
                  ],
                }),
              ],
            }),
            i("p", {
              className: "gd-lead",
              children:
                "Help students find a first research experience, equip a school chapter or support a healthcare event.",
            }),
          ],
        }),
        l("div", {
          className: "at-wing",
          "data-room": e,
          children: [
            i(io, {
              name: "pavilion",
              sizes: "(max-width:1150px) 95vw, 1050px",
              alt: "An open model with a laboratory, a chapter meeting room and an auditorium.",
            }),
            i("div", {
              className: "at-wing-controls at-js",
              role: "group",
              "aria-label": "Explore possible uses of support",
              children: Ub.map(([a], o) =>
                i(
                  "button",
                  {
                    type: "button",
                    ...t(o, "use-details"),
                    children: i("span", { children: a }),
                  },
                  a,
                ),
              ),
            }),
          ],
        }),
        l("div", {
          className: "at-use",
          "data-preview-panel": !0,
          children: [
            i(Fe, {
              id: "use-details",
              className: "at-js",
              index: e,
              children: Ub.map(([a, o, r]) =>
                l(
                  "div",
                  {
                    children: [
                      i("h3", { children: o }),
                      i("p", { children: r }),
                    ],
                  },
                  a,
                ),
              ),
            }),
            i("noscript", {
              children: Ub.map(([a, o, r]) =>
                l(
                  "div",
                  {
                    children: [
                      i("h3", { children: o }),
                      i("p", { children: r }),
                    ],
                  },
                  a,
                ),
              ),
            }),
            l("div", {
              className: "at-fundraise",
              children: [
                i("p", {
                  children:
                    "Tell our fundraising team what you have in mind and any requirements for your gift.",
                }),
                l("a", {
                  href: q.mailto.fundraising,
                  className: "gd-go",
                  children: [
                    i("span", { children: q.emails.fundraising }),
                    i(at, { size: 17, "aria-hidden": !0 }),
                  ],
                }),
              ],
            }),
          ],
        }),
        l("aside", {
          className: "at-caveat",
          "aria-labelledby": "allowable-title",
          children: [
            i("h3", {
              id: "allowable-title",
              children: "Where contributions can help",
            }),
            i("ul", { children: l3.map((a) => i("li", { children: a }, a)) }),
            i("p", {
              className: "gd-note",
              children:
                "Specific uses depend on the approved budget and any restrictions on the contribution.",
            }),
          ],
        }),
      ],
    }),
  });
}
function _b() {
  return l(P.Fragment, {
    children: [
      i("section", {
        id: "progress",
        className: "gd gd-giving",
        "aria-labelledby": "grow-title",
        children: l("div", {
          className: "gd-wrap gd-growth",
          children: [
            l("div", {
              className: "gd-ask",
              children: [
                l("p", {
                  className: "gd-label",
                  children: [
                    i(li, { size: 17, "aria-hidden": !0 }),
                    "Support Future Physicians",
                  ],
                }),
                l("h1", {
                  id: "grow-title",
                  children: [
                    "Help students take ",
                    i("em", { children: "the first step." }),
                  ],
                }),
                i("p", {
                  className: "gd-lead",
                  children:
                    "Help a student find a lab, start a school chapter or hear from a healthcare professional.",
                }),
                l("div", {
                  className: "gd-actions",
                  children: [
                    i(xe, {
                      href: q.links.donation,
                      primary: !0,
                      external: !0,
                      children: "Donate via HCB",
                    }),
                    l("a", {
                      className: "gd-alt",
                      href: q.contact.fundraising.href,
                      children: [
                        "Discuss sponsorship",
                        i(Yt, { size: 17, "aria-hidden": !0 }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
            i(V2, {}),
            l("div", {
              className: "gd-counts",
              children: [
                i("p", {
                  className: "gd-note",
                  children:
                    "This total includes donations and grants recorded through HCB.",
                }),
                l("details", {
                  children: [
                    i("summary", { children: "What this total includes" }),
                    i("p", {
                      children:
                        "The total shown is a dated snapshot from HCB. This figure measures revenue over the life of the project. The wage funding facilitated through workforce partners is a separate measure.",
                    }),
                  ],
                }),
                l("div", {
                  className: "gd-actions",
                  children: [
                    l("a", {
                      className: "gd-link",
                      href: "#ways-to-help",
                      children: [
                        "Choose a way to help",
                        i(pa, { "aria-hidden": !0, size: 16 }),
                      ],
                    }),
                    l("a", {
                      className: "gd-link",
                      href: "#donate",
                      children: [
                        "About donations",
                        i(pa, { "aria-hidden": !0, size: 16 }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      }),
      i(_2, {}),
      i(X2, {}),
      i("section", {
        className: "gd gd-space at-mail",
        id: "donate",
        "aria-labelledby": "sponsor-title",
        children: l("div", {
          className: "gd-wrap at-dispatch",
          children: [
            l("div", {
              className: "at-send",
              children: [
                i("p", { className: "gd-label", children: "Donations" }),
                l("h2", {
                  id: "sponsor-title",
                  children: ["Give through ", i("em", { children: "HCB." })],
                }),
                i("p", { children: q.fiscalSponsor.relationship }),
                l("a", {
                  className: "gd-go",
                  href: q.links.donation,
                  target: "_blank",
                  rel: "noopener noreferrer",
                  children: [
                    "Open the donation page ",
                    i(at, { size: 18, "aria-hidden": !0 }),
                  ],
                }),
              ],
            }),
            i(io, {
              name: "postbox",
              sizes: "(max-width:760px) 200px, (max-width:1100px) 28vw, 380px",
            }),
            l("div", {
              className: "at-stationery",
              children: [
                i("div", {
                  className: "at-postmark",
                  "aria-hidden": "true",
                  children: i(Yt, { size: 22 }),
                }),
                i("h3", { children: "Fiscal sponsorship" }),
                i("p", { children: q.fiscalSponsor.donationNotice }),
                i(xe, {
                  href: "https://hcb.hackclub.com/branding",
                  external: !0,
                  children: "Review HCB fiscal-sponsorship information",
                }),
              ],
            }),
          ],
        }),
      }),
    ],
  });
}
function W2({ photo: e, eager: t = !1 }) {
  let a = dl[e];
  return l("figure", {
    className: "fp-photo-frame",
    children: [
      i(ye, {
        src: "/model/" + e + ".webp",
        width: a.width,
        height: a.height,
        alt: a.alt,
        decoding: "async",
        loading: t ? "eager" : "lazy",
        fetchPriority: t ? "high" : void 0,
      }),
      l("figcaption", {
        children: ["Illustrative photo \xB7 ", a.photographer],
      }),
    ],
  });
}
var Up = [
  [
    "Opportunities",
    "/opportunities",
    "What could I try?",
    "Compare research, shadowing and service opportunities from healthcare and community organizations.",
  ],
  [
    "Chapters",
    "/chapters",
    "Who can I learn with?",
    "Find out how students share resources and organize activities through school chapters.",
  ],
  [
    "Partners",
    "/partners",
    "How can we host students?",
    "Talk with our outreach team about your program, eligibility criteria and application process.",
  ],
];
function Y2() {
  let { index: e, choice: t, show: a } = _e();
  return i("section", {
    id: "pathways",
    className: "gd gd-space at-routes",
    "aria-labelledby": "path-heading",
    children: l("div", {
      className: "gd-wrap at-paths",
      children: [
        l("div", {
          className: "at-paths-intro",
          children: [
            l("p", {
              className: "gd-label",
              children: [
                i(po, { size: 17, "aria-hidden": !0 }),
                "How it works",
              ],
            }),
            l("h2", {
              id: "path-heading",
              children: [
                "Different ways to explore ",
                i("em", { children: "healthcare." }),
              ],
            }),
            i("p", {
              className: "gd-lead",
              children:
                "Learn on your own, bring a classmate or offer students a place to learn. Each path starts with a different question.",
            }),
          ],
        }),
        l("div", {
          className: "at-signpost",
          children: [
            l("div", {
              className: "at-fork",
              children: [
                i(io, {
                  name: "junction",
                  sizes:
                    "(max-width:720px) 95vw, (max-width:900px) 690px, (max-width:1250px) 52vw, 684px",
                  alt: "Three paths lead to a field guide, a school and a hospital.",
                }),
                i("div", {
                  role: "group",
                  className: "at-stops at-js",
                  "aria-label": "Preview a path",
                  children: Up.map(([o], r) =>
                    i(
                      "button",
                      {
                        type: "button",
                        "aria-label": "Preview " + o,
                        ...t(r, "path-story"),
                        children: i("span", { children: r + 1 }),
                      },
                      o,
                    ),
                  ),
                }),
              ],
            }),
            i("div", {
              className: "at-arrows",
              children: Up.map(([o, r], n) =>
                l(
                  "a",
                  {
                    href: r,
                    "data-picked": e === n,
                    onPointerMove: (s) => {
                      s.pointerType !== "touch" &&
                        !s.buttons &&
                        n !== e &&
                        a(n);
                    },
                    onFocus: () => a(n),
                    children: [
                      i("span", { "aria-hidden": "true", children: n + 1 }),
                      o,
                      i(at, { size: 16, "aria-hidden": !0 }),
                    ],
                  },
                  r,
                ),
              ),
            }),
          ],
        }),
        l("div", {
          className: "at-path-story",
          "data-preview-panel": !0,
          children: [
            i(Fe, {
              id: "path-story",
              className: "at-js",
              index: e,
              children: Up.map(([o, , r, n], s) =>
                l(
                  "div",
                  {
                    children: [
                      l("div", {
                        className: "at-question",
                        children: [
                          i("span", { "aria-hidden": "true", children: s + 1 }),
                          i("h3", { children: r }),
                        ],
                      }),
                      i("p", { children: n }),
                    ],
                  },
                  o,
                ),
              ),
            }),
            i("noscript", {
              children: Up.map(([o, r, n, s]) =>
                l(
                  "div",
                  {
                    children: [
                      i("h3", { children: n }),
                      i("p", { children: s }),
                      i(xe, { href: r, children: o }),
                    ],
                  },
                  o,
                ),
              ),
            }),
          ],
        }),
      ],
    }),
  });
}
var Gb = [
  [
    "Access",
    "Make useful healthcare-career information easier to find and navigate.",
    "Access",
    "bridge",
  ],
  [
    "Trust",
    "Label sources, relationships, limitations, and outcomes honestly.",
    "Trust",
    "beacon",
  ],
  [
    "Service",
    "Build programs and tools around practical student and partner needs.",
    "Service",
    "experience/service",
  ],
  [
    "Student agency",
    "Give students information and organization tools without making decisions for them.",
    "Agency",
    "experience/mic",
  ],
  [
    "Responsible partnership",
    "Protect student information and respect each program\u2019s real requirements.",
    "Partnership",
    "experience/sponsor",
  ],
  [
    "Accuracy",
    "Review details, correct errors, and avoid claims that cannot be substantiated.",
    "Accuracy",
    "scope",
  ],
  [
    "Opportunity transparency",
    "Keep eligibility, deadlines, application paths, and status understandable.",
    "Transparency",
    "experience/guide",
  ],
];
function j2() {
  let { index: e, choice: t } = _e();
  return i("section", {
    id: "commitments",
    className: "gd gd-space at-commitments",
    "aria-labelledby": "commitments-heading",
    children: l("div", {
      className: "gd-wrap",
      children: [
        l("header", {
          className: "at-values-heading",
          children: [
            i("p", { className: "gd-label", children: "Our values" }),
            l("h2", {
              id: "commitments-heading",
              children: [
                "What students ",
                i("em", { children: "can expect." }),
              ],
            }),
            i("p", {
              className: "gd-lead",
              children:
                "Students choose what to pursue. Program hosts decide whom to accept. We help make the options and application steps clear.",
            }),
          ],
        }),
        l("div", {
          className: "at-volume",
          children: [
            l("div", {
              className: "at-contents",
              children: [
                l("h3", {
                  id: "values-heading",
                  children: [
                    i(Ft, { size: 20, "aria-hidden": !0 }),
                    "Read our seven commitments",
                  ],
                }),
                i("div", {
                  className: "at-page-tabs at-js",
                  role: "group",
                  "aria-labelledby": "values-heading",
                  children: Gb.map(([a, , o], r) =>
                    l(
                      "button",
                      {
                        type: "button",
                        ...t(r, "values-pages"),
                        "aria-label": a,
                        children: [
                          l("span", {
                            "aria-hidden": "true",
                            children: ["0", r + 1],
                          }),
                          i("b", { children: a }),
                          i("strong", { children: o }),
                        ],
                      },
                      a,
                    ),
                  ),
                }),
                i("noscript", {
                  children: i("dl", {
                    children: Gb.map(([a, o]) =>
                      l(
                        "div",
                        {
                          children: [
                            i("dt", { children: a }),
                            i("dd", { children: o }),
                          ],
                        },
                        a,
                      ),
                    ),
                  }),
                }),
              ],
            }),
            i(Fe, {
              id: "values-pages",
              className: "at-pages at-js",
              index: e,
              children: Gb.map(([a, o, , r], n) =>
                l(
                  "div",
                  {
                    className: "at-leaf",
                    children: [
                      l("span", {
                        className: "at-ribbon",
                        "aria-hidden": "true",
                        children: ["0", n + 1],
                      }),
                      i("div", {
                        className: "at-drawing",
                        children: i(Mt, { name: r }),
                      }),
                      i("h4", { children: a }),
                      i("p", { children: o }),
                    ],
                  },
                  a,
                ),
              ),
            }),
          ],
        }),
        i(xe, {
          href: "/contact#general-support",
          children: "Report a listing that needs an update",
        }),
      ],
    }),
  });
}
function Vb() {
  return l(P.Fragment, {
    children: [
      i("section", {
        id: "our-story",
        className: "gd at-preface",
        "aria-labelledby": "start-heading",
        children: l("div", {
          className: "gd-wrap at-preface-inner",
          children: [
            l("div", {
              className: "at-title",
              children: [
                i("p", {
                  className: "gd-label",
                  children: "About Future Physicians",
                }),
                l("h1", {
                  id: "start-heading",
                  children: ["Where can I ", i("em", { children: "start?" })],
                }),
              ],
            }),
            l("div", {
              className: "at-lawn",
              children: [
                i(W2, { photo: "lawn", eager: !0 }),
                i(io, {
                  name: "crossing",
                  sizes:
                    "(max-width:600px) 96vw, (max-width:850px) 580px, (max-width:1220px) 51vw, 660px",
                  eager: !0,
                }),
              ],
            }),
            l("div", {
              className: "at-preface-copy",
              children: [
                i("p", {
                  children:
                    "You might know you want to help in a hospital. It\u2019s harder to know which teams welcome students and how to apply.",
                }),
                i("p", {
                  children:
                    "Future Physicians brings healthcare opportunities together so you can explore careers, compare requirements and learn with other students.",
                }),
                l("div", {
                  className: "gd-actions",
                  children: [
                    i(xe, {
                      href: "/programs",
                      primary: !0,
                      children: "What we do",
                    }),
                    i(B, {
                      className: "gd-alt",
                      href: "/impact",
                      children: "See our impact",
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      }),
      i(Y2, {}),
      i(j2, {}),
      i(bt, {
        eyebrow: "Our work",
        title: "What does access look like?",
        description:
          "See how we count participation, how partners support students and what happened at our Global Healthcare Seminar.",
        actions: l(P.Fragment, {
          children: [
            i(B, { className: je, href: "/impact", children: "View impact" }),
            i(B, {
              className: de,
              href: "/contact",
              children: "Contact Future Physicians",
            }),
          ],
        }),
      }),
    ],
  });
}
var d3 = [
  {
    value: cl[0].value,
    label: cl[0].label,
    art: "bag",
    note: "Students explored healthcare through FP programs, from finding a listing to joining a school chapter.",
    href: Me.students,
    action: "Explore student pathways",
  },
  {
    value: "200",
    label: "Verified opportunities listed",
    art: "scope",
    note: "FP reviewed the listings. Eligibility, deadlines and availability can change, so check the provider\u2019s page.",
    href: bo[0].href,
    action: bo[0].action,
  },
  {
    value: cl[1].value,
    label: "Youth-intern wage funding",
    art: "bridge",
    note: "This figure covers documented or approved wage funding facilitated through partner programs. FP supervised about 300 youth interns. FP did not raise these funds or pay interns directly.",
    href: bo[1].href,
    action: bo[1].action,
  },
  {
    value: "20K",
    label: "Combined audience",
    art: "experience/letter",
    note: "FP\u2019s estimate adds TikTok, LinkedIn and Instagram followers to newsletter subscribers. One person can appear on multiple channels.",
    href: bo[3].href,
    action: bo[3].action,
  },
];
function K2() {
  return i("section", {
    className: "gd gd-trail gd-space",
    id: "organization-impact",
    "aria-labelledby": "gd-impact-report",
    children: l("div", {
      className: "gd-wrap",
      children: [
        l("p", {
          className: "gd-label",
          children: ["FP team report \xB7 ", Nc],
        }),
        l("h2", {
          id: "gd-impact-report",
          children: [
            "Students, opportunities ",
            i("em", { children: "and support." }),
          ],
        }),
        i("ol", {
          className: "gd-path",
          children: d3.map((e, t) =>
            l(
              "li",
              {
                children: [
                  l("div", {
                    className: "gd-model-stop",
                    children: [
                      l("svg", {
                        className: "gd-track",
                        width: "100",
                        height: "100",
                        viewBox: "0 0 100 100",
                        preserveAspectRatio: "none",
                        fill: "none",
                        "aria-hidden": !0,
                        children: [
                          l("g", {
                            className: "gd-east",
                            children: [
                              i("path", {
                                d: "M0 50C14 50 24 28 50 28S86 50 100 50",
                              }),
                              i("path", {
                                d: "M0 50C14 50 24 28 50 28S86 50 100 50",
                              }),
                            ],
                          }),
                          l("g", {
                            className: "gd-south",
                            children: [
                              i("path", {
                                d: "M50 0C50 16 23 22 23 50S50 84 50 100",
                              }),
                              i("path", {
                                d: "M50 0C50 16 23 22 23 50S50 84 50 100",
                              }),
                            ],
                          }),
                        ],
                      }),
                      i(Mt, { name: e.art }),
                    ],
                  }),
                  l("div", {
                    className: "gd-report-entry",
                    children: [
                      l("h3", {
                        children: [
                          i("strong", { children: e.value }),
                          i("span", { children: e.label }),
                        ],
                      }),
                      i("p", { children: e.note }),
                      i(xe, {
                        href: e.href,
                        external: t === 3,
                        children: e.action,
                      }),
                    ],
                  }),
                ],
              },
              e.label,
            ),
          ),
        }),
      ],
    }),
  });
}
function Z2() {
  return i("section", {
    className: "gd gd-event gd-space",
    id: "seminar-impact",
    "aria-labelledby": "gd-seminar-title",
    children: l("div", {
      className: "gd-wrap",
      children: [
        l("div", {
          className: "gd-ticket-head",
          children: [
            l("div", {
              children: [
                l("p", {
                  className: "gd-label",
                  children: [
                    "Completed event \xB7",
                    " ",
                    i("time", { dateTime: oe.isoDate, children: oe.date }),
                  ],
                }),
                l("h2", {
                  id: "gd-seminar-title",
                  children: [
                    "Global Healthcare ",
                    i("em", { children: "Seminar" }),
                  ],
                }),
                i("p", {
                  children:
                    "Students asked healthcare professionals about careers in medicine. FP reported these figures for the seminar.",
                }),
                i(xe, {
                  primary: !0,
                  href: Me.seminar,
                  children: "View the seminar recap",
                }),
              ],
            }),
            i("div", {
              className: "gd-stage",
              children: i(Mt, { name: "experience/sponsor" }),
            }),
          ],
        }),
        i("div", {
          className: "gd-audience-counts",
          children: zp.map((e) =>
            l(
              "article",
              {
                children: [
                  l("h3", {
                    children: [
                      i("strong", { children: e.value }),
                      i("span", { children: e.label }),
                    ],
                  }),
                  i("p", { children: e.definition }),
                ],
              },
              e.label,
            ),
          ),
        }),
        l("a", {
          className: "gd-link",
          href: Me.events,
          children: [
            "Explore all events",
            i(ge, { size: 17, "aria-hidden": !0 }),
          ],
        }),
      ],
    }),
  });
}
function Xb() {
  return l(P.Fragment, {
    children: [
      i(yt, {
        actions: l(P.Fragment, {
          children: [
            l(B, {
              className: je,
              href: "#organization-impact",
              children: [
                "View the impact snapshot",
                i(ge, { "aria-hidden": "true", className: "size-4" }),
              ],
            }),
            i(B, {
              className: de,
              href: "/support",
              children: "View grants and support",
            }),
          ],
        }),
        art: "beacon",
        eyebrow: "Our impact",
        title: l(P.Fragment, {
          children: ["Healthcare within ", i("em", { children: "reach." })],
        }),
        description:
          "Follow the path from looking for a first opportunity to getting support through a workforce program.",
        note: i(B, {
          href: "/#impact",
          children: "Explore the November 2026 impact mural \u2192",
        }),
      }),
      i(K2, {}),
      i(Z2, {}),
      i(bt, {
        actions: l(P.Fragment, {
          children: [
            i(B, {
              className: de,
              href: "/support",
              children: "Support the work",
            }),
            i(B, {
              className: de,
              href: "/partners",
              children: "Explore partnership",
            }),
          ],
        }),
        description:
          "Support student programs or work with Future Physicians to create clear, responsible pathways into healthcare.",
        eyebrow: "Build the next chapter",
        title: "Help expand the next set of opportunities.",
      }),
    ],
  });
}
const Qp = React;
import { Accordion as An } from "@base-ui/react/accordion";
var hI = [
  "bag",
  "scope",
  "experience/guide",
  "hospital",
  "stage",
  "experience/letter",
];
function C3({ items: e }) {
  return l(P.Fragment, {
    children: [
      i(An.Root, {
        className: "gd-switch gd-leaves",
        multiple: !0,
        children: e.map((t) =>
          l(
            An.Item,
            {
              className: "gd-leaf",
              value: t.id,
              children: [
                i(An.Header, {
                  children: l(An.Trigger, {
                    children: [
                      i("span", { children: t.question }),
                      i(qu, { size: 20, "aria-hidden": !0 }),
                    ],
                  }),
                }),
                i(An.Panel, {
                  className: "gd-answer",
                  children: i("p", { children: t.answer }),
                }),
              ],
            },
            t.id,
          ),
        ),
      }),
      i("noscript", {
        children: e.map((t) =>
          l(
            "details",
            {
              className: "gd-leaf",
              children: [
                i("summary", { children: t.question }),
                i("p", { children: t.answer }),
              ],
            },
            t.id,
          ),
        ),
      }),
    ],
  });
}
function gI() {
  let [e, t] = (0, Qp.useState)(""),
    a = (0, Qp.useRef)(null),
    o = e.trim().toLowerCase().split(/\s+/),
    r = bb.map((c) => ({
      ...c,
      items: c.items.filter((d) =>
        o.every((p) =>
          [c.title, d.question, d.answer].join(" ").toLowerCase().includes(p),
        ),
      ),
    })),
    n = r.reduce((c, d) => c + d.items.length, 0),
    s = !!e.trim();
  function u() {
    (t(""), a.current?.focus({ preventScroll: !0 }));
  }
  return l("div", {
    className: "gd gd-questions",
    children: [
      i("div", {
        className: "gd-directory",
        id: "topics",
        children: l("div", {
          className: "gd-wrap",
          children: [
            l("div", {
              className: "gd-question-head",
              children: [
                l("div", {
                  children: [
                    i("p", {
                      className: "gd-label",
                      children: "Frequently asked questions",
                    }),
                    l("h1", {
                      children: ["How can we ", i("em", { children: "help?" })],
                    }),
                  ],
                }),
                l("div", {
                  children: [
                    l("div", {
                      className: "gd-switch gd-lookup",
                      role: "search",
                      "aria-label": "Frequently asked questions",
                      children: [
                        i("label", {
                          htmlFor: "question-search",
                          className: "sr-only",
                          children: "Find a question or answer",
                        }),
                        i(Oa, { "aria-hidden": !0, size: 21 }),
                        i("input", {
                          type: "search",
                          id: "question-search",
                          ref: a,
                          value: e,
                          onChange: (c) => t(c.target.value),
                          placeholder: "Find a question or answer",
                          autoComplete: "off",
                        }),
                        !!e &&
                          i("button", {
                            type: "button",
                            onClick: u,
                            "aria-label": "Clear search",
                            children: i(nt, { "aria-hidden": !0, size: 19 }),
                          }),
                      ],
                    }),
                    l("div", {
                      className: "gd-faq-links",
                      children: [
                        i(xe, {
                          href: q.contact.generalSupport.href,
                          children: "Contact support",
                        }),
                        i(xe, {
                          href: "/opportunities",
                          children: "Explore opportunities",
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
            i("nav", {
              "aria-label": "FAQ categories",
              className: "gd-tiles",
              children: r.map((c, d) =>
                l(
                  "a",
                  {
                    className: "gd-topic",
                    href: "#" + c.id,
                    hidden: !c.items.length,
                    children: [
                      i(Mt, { name: hI[d] }),
                      i("span", { children: c.title }),
                      i(pa, { "aria-hidden": !0, size: 15 }),
                    ],
                  },
                  c.id,
                ),
              ),
            }),
            i("div", {
              className: "gd-results",
              role: "status",
              children:
                s &&
                (n
                  ? n + (n === 1 ? " matching question" : " matching questions")
                  : "No matching questions. Try a shorter phrase or clear your search."),
            }),
          ],
        }),
      }),
      l("div", {
        className: "gd-wrap gd-volumes",
        children: [
          r.map((c, d) =>
            l(
              "section",
              {
                className: "gd-volume",
                id: c.id,
                "aria-labelledby": c.id + "-label",
                hidden: !c.items.length,
                children: [
                  l("div", {
                    className: "gd-binding",
                    children: [
                      i(Mt, { name: hI[d] }),
                      i("h2", { id: c.id + "-label", children: c.title }),
                      l("a", {
                        href: "#topics",
                        className: "gd-link",
                        children: [
                          "All topics ",
                          i(vu, { size: 16, "aria-hidden": !0 }),
                        ],
                      }),
                    ],
                  }),
                  i(C3, { items: c.items }),
                ],
              },
              c.id,
            ),
          ),
          l("div", {
            className: "gd-actions gd-guide-end",
            children: [
              i("p", {
                children:
                  "Always check the host\u2019s official requirements before applying.",
              }),
              i(xe, { href: "/students", children: "For students" }),
              i(xe, { href: "/partners", children: "For partners" }),
            ],
          }),
        ],
      }),
    ],
  });
}
var k3 = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: vb.map((e) => ({
    "@type": "Question",
    name: e.question,
    acceptedAnswer: { "@type": "Answer", text: e.answer },
  })),
};
function ev() {
  return l(P.Fragment, {
    children: [
      i("script", {
        dangerouslySetInnerHTML: { __html: JSON.stringify(k3) },
        type: "application/ld+json",
      }),
      i(gI, {}),
      i(bt, {
        actions: i(B, {
          className: de,
          href: "/contact",
          children: "Contact Future Physicians",
        }),
        description:
          "Find the right person for student support, a program partnership or a gift.",
        eyebrow: "Contact",
        title: "Still have a question?",
      }),
    ],
  });
}
var N3 = [
  {
    ariaLabel: "Follow Future Physicians on Instagram",
    href: q.links.instagram,
    platform: "instagram",
  },
  {
    ariaLabel: "Follow Future Physicians on TikTok",
    href: q.links.tiktok,
    platform: "tiktok",
  },
  {
    ariaLabel: "Follow Future Physicians on LinkedIn",
    href: q.links.linkedin,
    platform: "linkedin",
  },
];
var R3 = [
  {
    ...q.contact.generalSupport,
    title: "Student & general help",
    image: "bag",
    description:
      "Get help with an account, an application or an incorrect listing. For general questions, start here too.",
    email: q.emails.support,
    mailto: q.mailto.support,
    link: "/sign-in",
    action: "Sign in to your workspace",
  },
  {
    id: "chapter-questions",
    title: "School chapters",
    image: "school",
    description:
      "Ask whether your school has a chapter. To start a new one, review the steps and use the official form.",
    link: "/chapters",
    action: "Explore school chapters",
  },
  {
    ...q.contact.partnerships,
    title: "Program partnerships",
    image: "hospital",
    description:
      "Tell outreach about the program you could host, where it takes place and who can apply.",
    email: q.emails.partnerships,
    mailto: q.mailto.partnerships,
    link: "/partners#steps",
    action: "Prepare a program inquiry",
  },
  {
    ...q.contact.fundraising,
    title: "Giving & sponsorship",
    image: "garden",
    description:
      "Discuss a grant, sponsorship, donation or in-kind gift. Include the purpose and any restrictions.",
    email: q.emails.fundraising,
    mailto: q.mailto.fundraising,
    link: "/support",
    action: "See giving options",
  },
];
function tv() {
  return l("div", {
    className: "gd gd-desk",
    id: "help-desk",
    children: [
      i("div", {
        className: "gd-foyer",
        children: l("div", {
          className: "gd-wrap",
          children: [
            l("div", {
              className: "gd-greeting",
              children: [
                i("p", {
                  className: "gd-label",
                  children: "Contact Future Physicians",
                }),
                l("h1", {
                  children: ["Who can ", i("em", { children: "help?" })],
                }),
                i("p", {
                  className: "gd-lead",
                  children:
                    "Choose a team below. Email links open a draft in your mail app.",
                }),
                l("div", {
                  className: "gd-actions",
                  children: [
                    l("a", {
                      className: "gd-go",
                      href: "#general-support",
                      children: [
                        "Email general support ",
                        i(Yt, { size: 17, "aria-hidden": !0 }),
                      ],
                    }),
                    i(xe, { href: "/faq", children: "Read the FAQ" }),
                  ],
                }),
              ],
            }),
            i(In, {
              name: "welcome",
              sizes: "(max-width: 739px) 80vw, (max-width: 1200px) 43vw, 530px",
              eager: !0,
            }),
          ],
        }),
      }),
      l("div", {
        className: "gd-wrap",
        children: [
          i("div", {
            className: "gd-boxes",
            children: R3.map((e) =>
              l(
                "article",
                {
                  id: e.id,
                  "aria-labelledby": e.id + "-title",
                  tabIndex: -1,
                  children: [
                    l("a", {
                      href: "mailto" in e ? e.mailto : e.link,
                      "aria-label": "email" in e ? e.email : e.action,
                      className: "gd-inquiry",
                      children: [
                        i(Mt, { name: e.image }),
                        l("div", {
                          children: [
                            i("h2", { id: e.id + "-title", children: e.title }),
                            i("p", { children: e.description }),
                          ],
                        }),
                        i("div", {
                          className: "gd-mailto",
                          children:
                            "email" in e
                              ? l(P.Fragment, {
                                  children: [
                                    i(Yt, { "aria-hidden": !0, size: 16 }),
                                    i("span", { children: e.email }),
                                  ],
                                })
                              : l(P.Fragment, {
                                  children: [
                                    e.action,
                                    i(ge, { "aria-hidden": !0, size: 16 }),
                                  ],
                                }),
                        }),
                      ],
                    }),
                    "email" in e
                      ? i(xe, { href: e.link, children: e.action })
                      : i(xe, {
                          href: "#general-support",
                          children: "Ask about joining",
                        }),
                  ],
                },
                e.id,
              ),
            ),
          }),
          l("section", {
            className: "gd-letter",
            "aria-labelledby": "gd-safety-title",
            children: [
              l("div", {
                children: [
                  l("p", {
                    className: "gd-label",
                    children: [
                      i(ma, { size: 19, "aria-hidden": !0 }),
                      "Before you send",
                    ],
                  }),
                  i("h2", {
                    id: "gd-safety-title",
                    children: "Protect private information.",
                  }),
                ],
              }),
              l("div", {
                children: [
                  i("p", {
                    children:
                      "Include the relevant page or program link and a short description. Do not email passwords, full identification documents, private student records or application materials. Use an authorized FP workflow for sensitive information.",
                  }),
                  i("p", {
                    children:
                      "Signed-in students can report a listing issue in the opportunity workspace when that option is available.",
                  }),
                  i(xe, {
                    href: "/privacy",
                    children: "Read our privacy policy",
                  }),
                ],
              }),
            ],
          }),
          l("div", {
            className: "gd-channels",
            children: [
              i("h2", { children: "Follow FP" }),
              i("div", {
                "aria-label": "Future Physicians public social channels",
                className: "mt-3 flex flex-wrap gap-3",
                role: "group",
                children: N3.map((e) =>
                  i(
                    "a",
                    {
                      "aria-label": e.ariaLabel,
                      className:
                        "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-white text-brand-navy shadow-sm transition hover:-translate-y-0.5 hover:border-primary/35 hover:bg-blue-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      "data-social-link": e.platform,
                      href: e.href,
                      rel: "noopener noreferrer",
                      target: "_blank",
                      children: i(ki, {
                        className: "size-[22px]",
                        platform: e.platform,
                      }),
                    },
                    e.platform,
                  ),
                ),
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
export {
  c2 as Header,
  o2 as Footer,
  kb as Home,
  Sb as Programs,
  Rb as Students,
  Tb as Partners,
  Db as Chapters,
  _b as Support,
  Vb as About,
  Xb as Impact,
  ev as FAQ,
  tv as Contact,
  Bb as Seminar,
};
