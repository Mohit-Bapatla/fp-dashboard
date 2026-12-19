"use client";

import {
  ArrowRight,
  Check,
  LockKeyhole,
  NotebookPen,
  Search,
} from "lucide-react";
import {
  Intro,
  Closing,
  FieldNotes,
  usePreview,
  Readout,
  ExperienceArt,
  Still,
  ObjectArt,
  GuideLink,
  SceneArt,
} from "./shared";
import * as React from "react";
import { ViewerRole } from "./viewer";
import { getDashboardEntryAction } from "@/lib/auth/dashboard-entry";
import { CampusLink } from "./campus-link";
import {
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/marketing/page-shell";

function ViewerLink({
  variant = "primary",
  returnTo,
}: {
  variant?: "primary" | "secondary";
  returnTo?: string;
}) {
  const role = React.useContext(ViewerRole);
  const action = getDashboardEntryAction({
    role,
    returnTo,
  });
  return (
    <CampusLink
      className={
        variant === "primary" ? primaryButtonClass : secondaryButtonClass
      }
      href={action.href}
      prefetch={false}
    >
      {action.label}
      <ArrowRight aria-hidden size={16} />
    </CampusLink>
  );
}

const guideSteps = [
  {
    title: "Apply through FP",
    art: "guide",
    what: "Prepare a profile",
    text: "Sign in to FP and open the listing. Check your profile, attach only the requested materials and review your answers before submitting. Track the status in Applications.",
  },
  {
    title: "External application",
    art: "service",
    what: "Follow the host’s instructions",
    text: "Check eligibility and the deadline. Use the host’s website or official email instructions to apply. Add the application to your FP tracker yourself.",
  },
  {
    title: "FP introduction",
    art: "letter",
    what: "Request an introduction",
    text: "Review the listing, then sign in to share your interest and the requested materials with FP. The host decides whether to move forward.",
  },
];

function StudentGuide() {
  const { index, choice } = usePreview();
  return (
    <section
      className="exp exp-guide"
      id="application-guide"
      aria-labelledby="exp-guide-title"
    >
      <div className="exp-inner exp-split">
        <div>
          <p className="exp-tag">Application guide</p>
          <h2 id="exp-guide-title">
            {"Where do I "}
            <em>apply?</em>
          </h2>
          <p className="exp-prose">
            Look for the application method on the listing. Choose it here to
            see what to do next.
          </p>
          <div
            className="exp-methods"
            role="group"
            aria-label="Application method"
          >
            {guideSteps.map(({ title, art }, position) => (
              <button
                key={title}
                type="button"
                {...choice(position, "method-note")}
              >
                <ExperienceArt name={art} />
                <span>{title}</span>
                <span className="exp-method-dot" aria-hidden>
                  {index === position && <Check size={15} strokeWidth={3} />}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="exp-booklet">
          <Readout index={index} id="method-note">
            {guideSteps.map((step, position) => (
              <div key={step.title}>
                <div className="exp-bookplate">
                  <ExperienceArt name={step.art} />
                  <span className="exp-leaf-no" aria-hidden="true">
                    0{position + 1}
                    {" / 03"}
                  </span>
                </div>
                <h3>{step.what}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </Readout>
        </div>
        <Still>
          {guideSteps.slice(1).map((step) => (
            <p key={step.title}>
              <strong>{step.title}.</strong> {step.text}
            </p>
          ))}
        </Still>
      </div>
      <p className="exp-inner exp-trust">
        <strong>What does verified mean?</strong>
        {
          " FP reviews sources, deadlines, eligibility and application instructions. Hosts make the final decisions. Verification doesn’t guarantee quality or placement."
        }
      </p>
    </section>
  );
}

const checklist = [
  [
    "Interests",
    "Education and interests",
    "Start with what you’re studying and which areas of healthcare you’d like to explore.",
  ],
  [
    "Schedule",
    "Location and availability",
    "Save where and when you’re available. Check each program’s schedule before you apply.",
  ],
  [
    "Documents",
    "Application materials",
    "Check which documents the host requests. Choose what to include with that application.",
  ],
];

const materials = [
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

function StudentKit() {
  const { index, choice } = usePreview();
  return (
    <section
      className="gd gd-space at-kit"
      id="application-kit"
      aria-labelledby="kit-title"
    >
      <div className="gd-wrap at-kit-spread">
        <div className="at-kit-intro">
          <p className="gd-label">
            <NotebookPen size={17} aria-hidden />
            Student profile
          </p>
          <h2 id="kit-title">
            {"Keep your materials "}
            <em>together.</em>
          </h2>
          <p className="gd-lead">
            Save your education, interests, location and availability. Reuse the
            details and documents you choose to share when you apply.
          </p>
        </div>
        <div className="at-binder">
          <div className="at-cover">
            <SceneArt
              name="portfolio"
              alt="An illustrated folder with a notebook, a calendar, paper dividers and a padlock."
              sizes="(max-width:600px) 95vw, (max-width:850px) 510px, (max-width:1250px) 44vw, 522px"
            />
            <div
              className="at-pockets at-js"
              role="group"
              aria-label="Explore the application kit"
            >
              {checklist.map(([label], position) => (
                <button
                  key={label}
                  type="button"
                  {...choice(position, "kit-guide")}
                >
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
          <Readout id="kit-guide" className="at-annotation at-js" index={index}>
            {checklist.map(([, title, description]) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </Readout>
          <noscript>
            <dl>
              {checklist.map(([, title, description]) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
          </noscript>
        </div>
        <div className="at-private">
          <LockKeyhole size={27} aria-hidden />
          <div>
            <h3>Your profile is private.</h3>
            <p>
              A partner can see only the information they’re authorized to use
              for a particular opportunity.
            </p>
            <GuideLink href="/privacy">
              How we handle your information
            </GuideLink>
          </div>
        </div>
        <div className="at-passes">
          {materials.map(([art, href, title, description]) => (
            <CampusLink key={href} href={href}>
              <div className="at-pass-art">
                <ObjectArt name={art} />
              </div>
              <div>
                <h3>
                  {title}
                  <ArrowRight aria-hidden size={18} />
                </h3>
                <p>{description}</p>
              </div>
            </CampusLink>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Students() {
  const role = React.useContext(ViewerRole);
  return (
    <React.Fragment>
      <Intro
        actions={
          <React.Fragment>
            <CampusLink className={primaryButtonClass} href="/opportunities">
              Explore opportunities
              <Search aria-hidden="true" className="size-4" />
            </CampusLink>
            <ViewerLink
              returnTo="/dashboard/student/onboarding"
              variant="secondary"
            />
          </React.Fragment>
        }
        art="bag"
        eyebrow="For students"
        title={
          <React.Fragment>
            {"Where do you want to "}
            <em>start?</em>
          </React.Fragment>
        }
        description="Find healthcare opportunities, save your shortlist and track applications with a free student profile."
        note={
          !role || role === "STUDENT" ? (
            <CampusLink href="/dashboard/student/discover">
              {role ? "Swipe through opportunities" : "Sign in to try Discover"}{" "}
              →
            </CampusLink>
          ) : null
        }
      />
      <StudentGuide />
      <StudentKit />
      <FieldNotes />
      <Closing
        actions={
          <React.Fragment>
            <CampusLink className={primaryButtonClass} href="/opportunities">
              Browse opportunities
            </CampusLink>
            <ViewerLink
              variant="secondary"
              returnTo="/dashboard/student/onboarding"
            />
          </React.Fragment>
        }
        description="Browse without signing in. A free student account lets you save listings and keep track of your next steps."
        eyebrow="Opportunity directory"
        title="Ready to explore?"
      />
    </React.Fragment>
  );
}
