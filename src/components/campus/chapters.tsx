"use client";

import { ChapterBook } from "./chapter-book";
import {
  ArrowRight,
  Building,
  Check,
  FileText,
  Leaf,
  UsersRound,
} from "lucide-react";
import { Closing, usePreview, Readout, ExperienceArt } from "./shared";
import * as React from "react";
import { siteConfig, seminar } from "@/lib/site-config";
import { CampusLink } from "./campus-link";
import { secondaryButtonClass } from "@/components/marketing/page-shell";

function chooseStep(control: HTMLButtonElement, keyboard: boolean) {
  if (!keyboard) return;
  const section = control.closest("section");
  requestAnimationFrame(() =>
    section?.querySelector<HTMLElement>(".exp-go")?.focus({
      preventScroll: true,
    }),
  );
}

const chapterSteps = [
  {
    name: "Plan",
    icon: UsersRound,
    title: "Find your founding team.",
    note: "Check your school’s rules. Find classmates who can lead with you, decide how to welcome members and sketch a first activity.",
    step: "Prepare the proposal",
    alt: "Blueprints, a notebook and a pencil on the foundation.",
  },
  {
    name: "Apply",
    icon: FileText,
    title: "Share your proposal.",
    note: "Introduce your school and leadership team in the official Google Form. Explain your plans and who will supervise activities.",
    step: "See how review works",
    alt: "Two classroom walls, arched windows and a chalkboard.",
  },
  {
    name: "Review",
    icon: Building,
    title: "Wait for approval.",
    note: "Talk through responsibilities with FP and follow your school’s requirements. Wait for approval before announcing a chapter or representing FP.",
    step: "Plan a first meeting",
    alt: "A table and chairs added to the classroom.",
  },
  {
    name: "Launch",
    icon: Leaf,
    title: "Bring students together.",
    note: "After approval, share accurate opportunities and plan activities your group can manage. Tell FP when leadership or contact details change.",
    step: "Choose a meeting idea",
    alt: "A completed meeting room with books, a microscope and plants.",
  },
];

function ChapterSteps() {
  const { index, show, choice } = usePreview(),
    current = chapterSteps[index];
  return (
    <section
      className="exp exp-build"
      aria-labelledby="exp-build-title"
      id="chapter-steps"
    >
      <div className="exp-inner">
        <div className="exp-build-title">
          <p className="exp-tag">Chapter guide</p>
          <h2 id="exp-build-title">
            {"How to start "}
            <em>a chapter.</em>
          </h2>
        </div>
        <div className="exp-room" aria-hidden="true">
          <div className="exp-room-light" />
          <div className="exp-drawing">
            <ExperienceArt name="room-4" />
          </div>
          {chapterSteps.map((stage, position) => (
            <div
              key={stage.name}
              className="exp-stage"
              data-active={position === index}
            >
              <ExperienceArt name={"room-" + (position + 1)} />
            </div>
          ))}
          {index === 0 && (
            <span className="exp-caption">Your chapter starts here</span>
          )}
        </div>
        <div className="exp-construction">
          <div
            role="group"
            className="exp-builder"
            aria-label="Choose a chapter stage"
          >
            {chapterSteps.map((stage, position) => (
              <button
                key={stage.name}
                type="button"
                {...choice(position, "room-note")}
              >
                <stage.icon size={21} aria-hidden />
                {stage.name}
              </button>
            ))}
          </div>
          <Readout className="exp-blueprint" id="room-note" index={index}>
            {chapterSteps.map((stage) => (
              <div key={stage.name}>
                <span className="sr-only">{stage.alt}</span>
                <h3>{stage.title}</h3>
                <p>{stage.note}</p>
              </div>
            ))}
          </Readout>
          <div className="exp-choices">
            {index === 3 ? (
              <CampusLink href="#first-meeting" className="exp-go">
                {current.step}
              </CampusLink>
            ) : (
              <button
                type="button"
                className="exp-go"
                onClick={(event) => {
                  if (index === 2)
                    chooseStep(event.currentTarget, event.detail === 0);
                  show(index + 1);
                }}
              >
                {current.step}
              </button>
            )}
            <CampusLink
              href={siteConfig.links.chapterApplication}
              rel="noopener noreferrer"
              target="_blank"
              className="exp-txt"
            >
              Open the registration form
            </CampusLink>
          </div>
          <details className="exp-notes">
            <summary>Read all four stages</summary>
            <ol>
              {chapterSteps.map((stage) => (
                <li key={stage.name}>
                  <strong>{stage.title}</strong> {stage.note}
                </li>
              ))}
            </ol>
          </details>
        </div>
      </div>
    </section>
  );
}

const meetingSteps = [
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
    href: "/events/" + seminar.slug,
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

function FirstMeeting() {
  const { index, choice } = usePreview(),
    meeting = meetingSteps[index];
  return (
    <section
      className="exp exp-meeting"
      id="first-meeting"
      aria-labelledby="exp-meet-title"
    >
      <div className="exp-inner">
        <div className="exp-meet-menu">
          <p className="exp-tag">First meeting planner</p>
          <h2 id="exp-meet-title">
            {"What will you "}
            <em>do together?</em>
          </h2>
          <p className="exp-prose">
            Explore three ideas for your chapter’s first meeting.
          </p>
          <div
            role="group"
            aria-label="Choose a meeting activity"
            className="exp-tray"
          >
            {meetingSteps.map((topic, position) => (
              <button
                key={topic.image}
                type="button"
                {...choice(position, "exp-plan")}
              >
                <span>
                  <ExperienceArt name={topic.image} />
                  {index === position && <Check size={19} aria-hidden />}
                </span>
                {topic.label}
              </button>
            ))}
          </div>
        </div>
        <article className="exp-plan" id="exp-plan">
          <Readout index={index}>
            {meetingSteps.map((topic) => (
              <div key={topic.label}>
                <h3>{topic.title}</h3>
                <p>{topic.intro}</p>
                <ul>
                  {topic.items.map(([title, detail]) => (
                    <li key={title}>
                      <strong>{title}</strong>
                      {" · "}
                      {detail}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Readout>
          <CampusLink className="exp-go" href={meeting.href}>
            {meeting.action} <ArrowRight size={17} aria-hidden />
          </CampusLink>
        </article>
        <noscript>
          {meetingSteps.slice(1).map((topic) => (
            <p key={topic.label}>
              <strong>{topic.label}.</strong> {topic.intro}{" "}
              {topic.items.map(([title, detail]) => (
                <span key={title}>
                  <b>{title}</b>
                  {" · "}
                  {detail}{" "}
                </span>
              ))}
              <CampusLink href={topic.href}>{topic.action}</CampusLink>
            </p>
          ))}
        </noscript>
        <p className="exp-support-note">
          <strong>For approved chapters</strong>
          {
            " · FP may offer guidance, communication materials and program updates. Funding, events and placements depend on availability and are never guaranteed."
          }
        </p>
      </div>
    </section>
  );
}

export function Chapters() {
  return (
    <React.Fragment>
      <ChapterBook />
      <ChapterSteps />
      <FirstMeeting />
      <Closing
        eyebrow="School chapters"
        title="Ready to share your plan?"
        description="Send your proposal to FP for review. You’ll complete the registration form in Google Forms."
        actions={
          <CampusLink
            className={secondaryButtonClass}
            href={siteConfig.links.chapterApplication}
            rel="noopener noreferrer"
            target="_blank"
          >
            {"Open the chapter application "}
            <ArrowRight size={17} aria-hidden />
          </CampusLink>
        }
      />
    </React.Fragment>
  );
}
