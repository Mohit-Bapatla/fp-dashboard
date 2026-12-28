"use client";

import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { useContext } from "react";
import { ArrowRight, Check, LockKeyhole } from "lucide-react";
import { getDashboardEntryAction } from "@/lib/auth/dashboard-entry";
import { ExperienceArt, SceneArt } from "./artwork";
import { CampusLink } from "./campus-link";
import { usePreview, Readout } from "./preview";
import { ViewerRole } from "./viewer";
import { StoryLink } from "./story-link";
import story from "./public-story.module.css";
import css from "./students.module.css";

const guideSteps = [
  {
    title: "Apply through FP",
    art: "guide",
    scene: "review-table",
    what: "Use your FP profile",
    text: "Sign in and open the listing. Review your profile, attach only what’s requested and submit. Track your status in Applications.",
  },
  {
    title: "External application",
    art: "service",
    scene: "notice",
    what: "Apply with the host",
    text: "Check eligibility and the deadline. Follow the host’s website or email instructions, then add the application to your FP tracker.",
  },
  {
    title: "FP introduction",
    art: "letter",
    scene: "postbox",
    what: "Request an introduction",
    text: "Sign in to share your interest and the requested materials with FP. The host decides whether to move forward.",
  },
] as const;

export function StudentGuide() {
  const { index, choice } = usePreview();
  return (
    <section
      className={css.apply}
      id="application-guide"
      aria-labelledby="exp-guide-title"
    >
      <div className={`${story.wrap} ${css.guide}`}>
        <div className={css.heading}>
          <h2 id="exp-guide-title">Where do I apply?</h2>
          <p>Choose the application method shown on your listing.</p>
        </div>
        <div
          className={`${story.interactive} ${css.methods}`}
          role="group"
          aria-label="Application method"
        >
          {guideSteps.map(({ title, art }, position) => (
            <button
              type="button"
              key={title}
              {...choice(position, "method-note")}
            >
              <ExperienceArt name={art} />
              <span>{title}</span>
              <ArrowRight size={20} aria-hidden />
            </button>
          ))}
        </div>
        <Readout
          className={`${story.interactive} ${css.methodNote}`}
          id="method-note"
          index={index}
        >
          {guideSteps.map(({ title, scene, what, text }) => (
            <div key={title}>
              <SceneArt
                name={scene}
                sizes="(max-width: 849px) 68vw, (max-width: 1540px) 28vw, 430px"
              />
              <h3>{what}</h3>
              <p>{text}</p>
            </div>
          ))}
        </Readout>
        <noscript>
          <dl>
            {guideSteps.map(({ title, text }) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </noscript>
        <p className={`${story.note} ${css.verified}`}>
          <strong>What does verified mean?</strong> FP checks sources,
          eligibility, deadlines and instructions. Hosts decide who gets in.
          Verification doesn’t guarantee quality or placement.
        </p>
      </div>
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

export function StudentKit() {
  const { index, choice } = usePreview();
  const role = useContext(ViewerRole);
  const action = getDashboardEntryAction({
    role,
    returnTo: "/dashboard/student/onboarding",
  });

  return (
    <section
      className={`${story.wrap} ${css.kit}`}
      id="application-kit"
      aria-labelledby="kit-title"
    >
      <div className={css.kitIntro}>
        <EmphasizedHeading
          as="h2"
          id="kit-title"
          before="One profile for"
          emphasis="your applications."
        />
        <p className={story.lead}>
          Browse without signing in. A free student profile lets you save
          opportunities, reuse materials and track applications.
        </p>
        <div className={story.actions}>
          <StoryLink href={action.href} primary>
            {action.label}
          </StoryLink>
          {(!role || role === "STUDENT") && (
            <StoryLink href="/dashboard/student/discover">
              {role ? "Swipe through opportunities" : "Sign in to try Discover"}
            </StoryLink>
          )}
        </div>
      </div>
      <div className={css.portfolio}>
        <div className={css.cover}>
          <SceneArt
            name="portfolio"
            alt="An illustrated folder with a notebook, calendar, dividers and a padlock."
            sizes="(max-width: 600px) 94vw, (max-width: 849px) 550px, (max-width: 1490px) 45vw, 650px"
          />
          <div
            className={`${story.interactive} ${css.pockets}`}
            role="group"
            aria-label="Explore the application kit"
          >
            {checklist.map(([label], position) => (
              <button
                key={label}
                type="button"
                {...choice(position, "kit-guide")}
              >
                {index === position && (
                  <Check size={16} strokeWidth={3} aria-hidden />
                )}
                {label}
              </button>
            ))}
          </div>
        </div>
        <Readout
          className={`${story.interactive} ${css.kitNote}`}
          index={index}
          id="kit-guide"
        >
          {checklist.map(([, title, text]) => (
            <div key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </Readout>
        <noscript>
          <dl>
            {checklist.map(([, title, text]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </noscript>
      </div>
      <div className={`${story.note} ${css.privacy}`}>
        <LockKeyhole size={20} aria-hidden />
        <p>
          <strong>Your profile is private.</strong> A partner can only see
          information they’re authorized to use for a particular opportunity.{" "}
          <CampusLink href="/privacy">
            How we handle your information
          </CampusLink>
        </p>
      </div>
    </section>
  );
}
