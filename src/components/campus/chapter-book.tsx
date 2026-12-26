"use client";
import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffectEvent, useLayoutEffect } from "react";
import { siteConfig } from "@/lib/site-config";
import { GardenArt } from "./artwork";
import { Readout } from "./preview";
import { useChapterPreview } from "./use-chapter-preview";
import { destinations } from "./content";
import guide from "./guide.module.css";
import styles from "./chapters.module.css";
import { CampusLink } from "./campus-link";

const meetingIdeas = [
  {
    name: "Research",
    title: "Find a lab together.",
    text: "Bring a research listing to a meeting. Compare what the team studies, who can apply and when applications close.",
    href: destinations.research,
    action: "Browse research",
  },
  {
    name: "Service",
    title: "Plan a supply drive.",
    text: "Ask a community group what it needs. Check volunteer age limits, supervision and school approval before collecting supplies.",
    href: destinations.volunteering,
    action: "Explore volunteer roles",
  },
  {
    name: "Speakers",
    title: "Ask about a day in medicine.",
    text: "Watch part of a past seminar. Collect questions and invite a local clinician to talk about their work.",
    href: destinations.seminar,
    action: "Watch the seminar recap",
  },
  {
    name: "Workshop",
    title: "Practice an application.",
    text: "Choose an open opportunity as a group. Make a checklist of the host’s requirements without sharing anyone’s private documents.",
    href: "/opportunities",
    action: "Browse opportunities",
  },
];
// A cached failure may precede hydration. Keep all four controls in place
// on a paper spread if the illustration cannot be displayed.
function checkBook(model: HTMLDivElement | null) {
  const book = model?.querySelector("img");
  model?.toggleAttribute(
    "data-paper",
    Boolean(book?.complete && !book.naturalWidth),
  );
}

export function ChapterBook() {
  const { choice, index, show } = useChapterPreview();
  const restore = useEffectEvent(show);
  const remember = useEffectEvent((event: MouseEvent) => {
    if (!(event.target instanceof Element) || !event.target.closest("a[href]"))
      return;
    const state = window.history.state;
    const chapterIdea = meetingIdeas[index].name;
    if (state?.chapterIdea === chapterIdea) return;
    window.history.replaceState({ ...state, chapterIdea }, "");
  });

  useLayoutEffect(() => {
    const position = meetingIdeas.findIndex(
      (idea) => idea.name === window.history.state?.chapterIdea,
    );
    if (position !== -1) restore(position);

    // Record this visit before a link navigates. Hovering or cycling the book
    // should neither write history repeatedly nor create extra Back steps.
    document.addEventListener("click", remember, true);
    return () => document.removeEventListener("click", remember, true);
  }, []);

  const entries = meetingIdeas.map((idea) => (
    <article key={idea.name}>
      <h2>{idea.title}</h2>
      <p>{idea.text}</p>
      <CampusLink className={guide.link} href={idea.href}>
        {idea.action} <ArrowRight size={17} aria-hidden />
      </CampusLink>
    </article>
  ));
  return (
    <section
      className={styles.life}
      id="chapter-life"
      aria-labelledby="chapter-title"
    >
      <div className={`${guide.wrap} ${styles.cover}`}>
        <div className={styles.intro}>
          <EmphasizedHeading
            as="h1"
            id="chapter-title"
            before="Student"
            emphasis="chapters"
          />
          <p>
            Explore healthcare with classmates. Invite a clinician to speak or
            plan a supply drive at your school.
          </p>
          <div className={styles.entry}>
            <CampusLink
              className={guide.button}
              href={siteConfig.contact.generalSupport.href}
            >
              Find out if my school has a chapter{" "}
              <ArrowRight size={17} aria-hidden />
            </CampusLink>
            <CampusLink
              className={guide.link}
              href={siteConfig.links.chapterApplication}
              rel="noopener noreferrer"
              target="_blank"
              aria-describedby="chapter-form"
            >
              Start a chapter <ArrowUpRight size={17} aria-hidden />
            </CampusLink>
            <span className="sr-only" id="chapter-form">
              Opens Google Forms
            </span>
          </div>
        </div>

        <div
          className={styles.model}
          ref={checkBook}
          onErrorCapture={(event) => checkBook(event.currentTarget)}
          onLoadCapture={(event) => checkBook(event.currentTarget)}
        >
          <p className={`${styles.hint} ${styles.interactive}`}>
            <svg aria-hidden viewBox="0 0 120 65" fill="none">
              <path d="M117 5C85 0 19 6 10 57M3 43C4 50 6 57 9 62L24 48" />
            </svg>
            Pick a number for a meeting idea
          </p>
          <GardenArt
            name="chapter-book"
            sizes="(max-width: 550px) 96vw, (max-width: 880px) 600px, (max-width: 1630px) 48vw, 780px"
            eager
            alt="An open book with a microscope, a service booth, a speaker’s stage and a workshop table connected by garden paths."
          />
          <div
            role="group"
            className={`${styles.stops} ${styles.interactive}`}
            aria-label="Explore the chapter model"
          >
            {meetingIdeas.map((idea, position) => (
              <button
                key={idea.name}
                type="button"
                {...choice(position, "gd-reader")}
                data-activity={idea.name}
                aria-label={"Stop " + (position + 1) + " · " + idea.name}
              >
                <span>{position + 1}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={guide.dark}>
        <div className={`${guide.wrap} ${styles.spread}`}>
          <div className={styles.interactive}>
            <div
              className={styles.key}
              role="group"
              aria-label="Chapter activities"
            >
              {meetingIdeas.map((idea, position) => (
                <button
                  key={idea.name}
                  type="button"
                  {...choice(position, "gd-reader")}
                >
                  <span aria-hidden>{position + 1}</span>
                  {idea.name}
                </button>
              ))}
            </div>
          </div>
          <div id="gd-reader" className={styles.reader} data-preview-panel>
            <Readout className={styles.interactive} index={index}>
              {entries}
            </Readout>
            <noscript>{entries}</noscript>
          </div>
        </div>
      </div>
    </section>
  );
}
