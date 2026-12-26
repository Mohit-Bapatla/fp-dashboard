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
          <EmphasizedHeading
            as="h2"
            id="exp-guide-title"
            before="Where do I"
            emphasis="apply?"
          />
          <p>
            Check the application method on the listing. Choose the matching
            option to see your next step.
          </p>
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
          className={`${story.interactive} ${story.dark} ${css.methodNote}`}
          id="method-note"
          index={index}
        >
          {guideSteps.map(({ title, what, text }, position) => (
            <div key={title}>
              <p className={css.methodType}>
                {title} <span aria-hidden>0{position + 1} / 03</span>
              </p>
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
          <strong>What does verified mean?</strong> FP reviews sources,
          deadlines, eligibility and application instructions. Hosts make the
          final decisions. Verification doesn’t guarantee quality or placement.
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
