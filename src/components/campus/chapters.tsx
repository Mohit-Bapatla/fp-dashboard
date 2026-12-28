"use client";

import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { ArrowDown, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { useRef } from "react";
import { siteConfig } from "@/lib/site-config";
import { ChapterBook } from "./chapter-book";
import { ExperienceArt } from "./artwork";
import { CampusLink } from "./campus-link";
import { destinations } from "./content";
import { ModelImage } from "./model-image";
import { photos } from "./photos";
import { Readout, usePreview } from "./preview";
import guide from "./guide.module.css";
import styles from "./chapters.module.css";

const chapterSteps = [
  {
    name: "Plan",
    title: "Find your founding team.",
    note: "Check your school’s club rules. Find classmates who can lead with you, decide how to welcome new members and sketch a first activity.",
    alt: "Blueprints, a notebook and a pencil on the foundation.",
  },
  {
    name: "Apply",
    title: "Share your proposal.",
    note: "Introduce your school and leadership team in the official Google Form. Describe your first activity and who will supervise it.",
    alt: "Two classroom walls, arched windows and a chalkboard.",
  },
  {
    name: "Review",
    title: "Wait for approval.",
    note: "Discuss responsibilities with FP and follow your school’s requirements. Wait for approval before announcing a chapter or representing FP.",
    alt: "A table and chairs added to the classroom.",
  },
  {
    name: "Launch",
    title: "Bring students together.",
    note: "After approval, share accurate opportunities and plan activities your group can manage. Tell FP when leadership or contact details change.",
    alt: "A completed meeting room with books, a microscope and plants.",
  },
];

function JoinChapter() {
  return (
    <section
      className={`${guide.wrap} ${styles.join}`}
      id="chapter-join"
      aria-labelledby="chapter-join-title"
    >
      <div>
        <h2 id="chapter-join-title">Join an existing chapter</h2>
        <p>
          Send student support your school’s name and city. Ask whether there’s
          a chapter, how to reach its leaders and when the group meets.
        </p>
        <div className={styles.actions}>
          <CampusLink
            className={guide.button}
            href={siteConfig.contact.generalSupport.href}
          >
            Contact student support <ArrowRight size={17} aria-hidden />
          </CampusLink>
          <CampusLink className={guide.link} href="#chapter-steps">
            How to start a chapter <ArrowDown size={17} aria-hidden />
          </CampusLink>
        </div>
      </div>
      <figure>
        <ModelImage
          src="/model/together.webp"
          width={640}
          height={427}
          alt={photos.together.alt}
          loading="lazy"
          decoding="async"
        />
        <figcaption>
          Illustrative photo · {photos.together.photographer}
        </figcaption>
      </figure>
    </section>
  );
}

// The pencil drawing completes the model's empty foundation. The next
// selection replaces the lines with the finished walls in the same space.
function RoomSketch() {
  return (
    <svg
      className={styles.sketch}
      viewBox="0 0 768 512"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path
        strokeWidth="3"
        d="M53 330V112L398 42 703 100V327M398 42V246M83 315V119L398 55 686 110V313"
      />
      <path
        strokeWidth="2"
        d="M52 112L82 119M686 110L703 100M428 86L650 126V266L428 220Z"
      />
      <path
        strokeWidth="4"
        d="M106 283V184C106 95 225 72 225 162V256ZM252 250V152C252 67 362 49 362 134V225Z"
      />
      <path
        strokeWidth="2"
        d="M165 113V270M108 181L224 158M106 236L224 209M308 83V237M252 152L362 132M252 202L362 179"
      />
      <path
        strokeDasharray="7 10"
        strokeWidth="1.8"
        d="M39 90L398 18 715 78M32 109V331M727 95V329M419 57V234M98 294L373 235M442 205V104L637 140V248Z"
      />
    </svg>
  );
}

function ChapterSteps() {
  const { index, show, choice } = usePreview();
  const next = chapterSteps[index + 1];
  const planner = useRef<HTMLAnchorElement>(null);

  return (
    <section
      className={styles.steps}
      aria-labelledby="exp-build-title"
      id="chapter-steps"
    >
      <div className={`${guide.wrap} ${styles.build}`}>
        <EmphasizedHeading
          as="h2"
          id="exp-build-title"
          before="How to start"
          emphasis="a chapter."
        />
        <div className={styles.workshop}>
          <div className={styles.room} aria-hidden>
            {index === 0 && <RoomSketch />}
            {chapterSteps.map((stage, position) => (
              <div
                key={stage.name}
                className={styles.stage}
                data-active={position === index}
              >
                <ExperienceArt name={"room-" + (position + 1)} />
              </div>
            ))}
          </div>
          <div
            role="group"
            className={`${styles.stages} ${styles.interactive}`}
            aria-label="Choose a chapter stage"
          >
            {chapterSteps.map((stage, position) => (
              <button
                key={stage.name}
                type="button"
                {...choice(position, "room-note")}
              >
                <span aria-hidden>{position + 1}</span>
                {stage.name}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.instructions} data-preview-panel>
          <Readout id="room-note" index={index} className={styles.interactive}>
            {chapterSteps.map((stage, position) => (
              <div key={stage.name}>
                <span className="sr-only">
                  Step {position + 1} of {chapterSteps.length}. {stage.alt}
                </span>
                <h3>{stage.title}</h3>
                <p>{stage.note}</p>
              </div>
            ))}
          </Readout>
          <div className={styles.actions}>
            {next ? (
              <button
                type="button"
                className={`${guide.button} ${styles.interactive}`}
                data-preview-action
                onClick={(event) => {
                  // The last button becomes an in-page link. Keep keyboard
                  // focus at the same point in the guide when the tag changes.
                  if (index === chapterSteps.length - 2 && event.detail === 0) {
                    requestAnimationFrame(() =>
                      planner.current?.focus({ preventScroll: true }),
                    );
                  }
                  show(index + 1);
                }}
              >
                {next.name === "Apply"
                  ? "See application steps"
                  : `Next step · ${next.name}`}{" "}
                <ArrowRight size={17} aria-hidden />
              </button>
            ) : (
              <CampusLink
                href="#first-meeting"
                className={guide.button}
                data-preview-action
                ref={planner}
              >
                Choose a meeting idea <ArrowDown size={17} aria-hidden />
              </CampusLink>
            )}
            <CampusLink
              href={siteConfig.links.chapterApplication}
              rel="noopener noreferrer"
              target="_blank"
              className={guide.link}
            >
              Open chapter application <ArrowUpRight size={17} aria-hidden />
            </CampusLink>
          </div>
          <details className={styles.allSteps}>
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
    href: destinations.volunteering,
  },
  {
    label: "Meet a speaker",
    image: "mic",
    title: "Ask about a day in healthcare.",
    intro:
      "Invite a local healthcare professional to describe their work. Use the seminar recording to plan your questions.",
    items: [
      ["Open", "Collect one question from each member."],
      ["Ask", "What surprised you in your first year in this role?"],
      ["Leave with", "A thank-you note and one career to explore."],
    ],
    action: "Watch the seminar",
    href: destinations.seminar,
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
    href: destinations.volunteering,
  },
];

function FirstMeeting() {
  const { index, choice } = usePreview();
  const agendas = meetingSteps.map((topic) => (
    <article key={topic.label}>
      <h3>{topic.title}</h3>
      <p>{topic.intro}</p>
      <dl>
        {topic.items.map(([title, detail]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      <CampusLink className={guide.button} href={topic.href}>
        {topic.action} <ArrowRight size={17} aria-hidden />
      </CampusLink>
    </article>
  ));

  return (
    <section
      className={`${guide.wrap} ${styles.meeting}`}
      id="first-meeting"
      aria-labelledby="exp-meet-title"
    >
      <div>
        <EmphasizedHeading
          as="h2"
          id="exp-meet-title"
          before="Plan your"
          emphasis="first meeting."
        />
        <div
          role="group"
          aria-label="Choose a meeting activity"
          className={`${styles.menu} ${styles.interactive}`}
        >
          {meetingSteps.map((topic, position) => (
            <button
              key={topic.image}
              type="button"
              {...choice(position, "exp-plan")}
            >
              <ExperienceArt name={topic.image} />
              {topic.label}
              <Check size={21} aria-hidden />
            </button>
          ))}
        </div>
      </div>
      <div className={`${guide.dark} ${styles.agenda}`}>
        <Readout id="exp-plan" index={index} className={styles.interactive}>
          {agendas}
        </Readout>
        <noscript>{agendas}</noscript>
      </div>
      <div className={styles.resources}>
        <p>
          <strong>For approved chapters.</strong> FP may offer guidance,
          communication materials and program updates. Activities vary by
          school. Approval doesn’t guarantee funding, events, hospital access or
          placement.
        </p>
        <CampusLink className={guide.link} href="/faq#chapters-events">
          Chapter and event FAQs <ArrowRight size={17} aria-hidden />
        </CampusLink>
      </div>
    </section>
  );
}

export function Chapters() {
  return (
    <div className={`fp-studio ${guide.guide} ${styles.chapters}`}>
      <ChapterBook />
      <JoinChapter />
      <ChapterSteps />
      <FirstMeeting />
    </div>
  );
}
