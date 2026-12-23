"use client";
import { ArrowDown, BookOpen, NotebookPen } from "lucide-react";
import { useEffectEvent, useLayoutEffect } from "react";
import { siteConfig } from "@/lib/site-config";
import {
  GardenArt,
  GuideLink,
  Readout,
  destinations,
  usePreview,
} from "./shared";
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
export function ChapterBook() {
  const { choice, index, show } = usePreview();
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
      <GuideLink href={idea.href}>{idea.action}</GuideLink>
    </article>
  ));
  return (
    <section
      className="gd gd-life"
      id="chapter-life"
      aria-labelledby="chapter-title"
    >
      <div className="gd-wrap gd-book">
        <div className="gd-book-head">
          <p className="gd-label">
            <BookOpen size={18} aria-hidden />
            Join or start a student chapter
          </p>
          <h1 id="chapter-title">
            {"Explore medicine "}
            <em>together.</em>
          </h1>
          <p className="gd-lead">
            Find classmates who share your interest in healthcare. Ask about a
            group at your school or apply to start one.
          </p>
          <div className="gd-actions">
            <GuideLink
              href={siteConfig.contact.generalSupport.href}
              primary={true}
            >
              Find out if my school has a chapter
            </GuideLink>
            <GuideLink
              href={siteConfig.links.chapterApplication}
              external={true}
            >
              Start a chapter
            </GuideLink>
          </div>
          <p className="gd-note">Chapter requests use Google Forms.</p>
        </div>
        <div className="gd-pop-up">
          <div className="gd-book-model">
            <GardenArt
              name="chapter-book"
              sizes="(max-width: 879px) 96vw, (max-width: 1400px) 53vw, 712px"
              eager={true}
              alt="An open book with a microscope, a service booth, a speaker’s stage and a workshop table connected by garden paths."
            />
            <div
              role="group"
              className="gd-switch gd-stops"
              aria-label="Explore the chapter model"
            >
              {meetingIdeas.map((idea, position) => (
                <button
                  key={idea.name}
                  type="button"
                  {...choice(position, "gd-reader")}
                  aria-label={"Stop " + (position + 1) + " · " + idea.name}
                >
                  <span>{position + 1}</span>
                </button>
              ))}
            </div>
          </div>
          <div
            className="gd-switch gd-tabs"
            data-selected={index}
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
        <div id="gd-reader" className="gd-reader" data-preview-panel={true}>
          <div className="gd-journal-heading">
            <p className="gd-label">
              <NotebookPen size={17} aria-hidden />
              Meeting ideas
            </p>
            <span aria-hidden="true">
              {String(index + 1).padStart(2, "0")} / 04
            </span>
          </div>
          <Readout className="gd-switch" index={index}>
            {entries}
          </Readout>
          <noscript>{entries}</noscript>
        </div>
        <section className="gd-join" aria-labelledby="chapter-join-title">
          <h2 id="chapter-join-title">Join an existing chapter</h2>
          <p>
            <CampusLink href={siteConfig.contact.generalSupport.href}>
              Contact student support
            </CampusLink>{" "}
            with your school’s name and city. Ask whether there’s a chapter at
            your school and how to reach its leaders.
          </p>
        </section>
        <div className="gd-qualify">
          <p className="gd-note">
            Activities vary by school. Approval doesn’t guarantee funding,
            hospital access or a placement.
          </p>
          <CampusLink className="gd-link" href="#chapter-steps">
            {"How to start a chapter "}
            <ArrowDown size={17} aria-hidden />
          </CampusLink>
        </div>
      </div>
    </section>
  );
}
