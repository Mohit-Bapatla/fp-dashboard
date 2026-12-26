"use client";

import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import type { CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { ObjectArt, SceneArt } from "./artwork";
import { Readout, usePreview } from "./preview";
import { StoryLink } from "./story-link";
import story from "./public-story.module.css";
import css from "./about.module.css";

const routes = [
  [
    "Opportunities",
    "/opportunities",
    "What could I try?",
    "Compare research, shadowing and service opportunities from healthcare and community organizations.",
    "Browse opportunities",
  ],
  [
    "Chapters",
    "/chapters",
    "Who can I learn with?",
    "Find out how students share resources and organize activities through school chapters.",
    "Find or start a chapter",
  ],
  [
    "Partners",
    "/partners",
    "How can we host students?",
    "Talk with our outreach team about your program, eligibility criteria and application process.",
    "Explore program partnerships",
  ],
];

export function Pathways() {
  const { index, choice } = usePreview();
  return (
    <section
      id="pathways"
      className={`${story.dark} ${css.pathways}`}
      aria-labelledby="path-heading"
    >
      <div className={`${story.wrap} ${css.paths}`}>
        <EmphasizedHeading
          as="h2"
          id="path-heading"
          before="Where can"
          emphasis="I start?"
        />
        <div className={css.junction}>
          <picture className="contents">
            <source
              media="(max-width: 470px)"
              srcSet="/model/atelier/junction-sm.webp"
            />
            <SceneArt
              name="junction"
              sizes="(max-width: 650px) 96vw, (max-width: 849px) 580px, (max-width: 1440px) 52vw, 768px"
              alt="Three paths lead to a field guide, a school and a hospital."
            />
          </picture>
          <div
            role="group"
            className={`${story.interactive} ${css.stops}`}
            aria-label="Preview a path"
          >
            {routes.map(([label], position) => (
              <button
                key={label}
                type="button"
                aria-label={"Preview " + label}
                {...choice(position, "path-story")}
              >
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
        <Readout
          index={index}
          id="path-story"
          className={`${story.interactive} ${css.story}`}
        >
          {routes.map(([label, href, heading, description, action]) => (
            <div key={label}>
              <h3>{heading}</h3>
              <p>{description}</p>
              <StoryLink href={href} primary>
                {action}
              </StoryLink>
            </div>
          ))}
        </Readout>
        <noscript>
          {routes.map(([label, href, heading, description, action]) => (
            <div key={label}>
              <h3>{heading}</h3>
              <p>{description}</p>
              <StoryLink href={href}>{action}</StoryLink>
            </div>
          ))}
        </noscript>
      </div>
    </section>
  );
}

const commitments = [
  [
    "Access",
    "Make useful healthcare-career information easier to find and navigate.",
    "bridge",
  ],
  [
    "Trust",
    "Label sources, relationships, limitations and outcomes honestly.",
    "beacon",
  ],
  [
    "Service",
    "Build programs and tools around practical student and partner needs.",
    "experience/service",
  ],
  [
    "Student agency",
    "Give students information and tools to stay organized while leaving the decisions to them.",
    "experience/mic",
  ],
  [
    "Responsible partnership",
    "Protect student information and respect each program’s requirements.",
    "experience/sponsor",
  ],
  [
    "Accuracy",
    "Review details, correct errors and avoid claims we can’t verify.",
    "scope",
  ],
  [
    "Opportunity transparency",
    "Make eligibility, deadlines, application steps and status easy to understand.",
    "experience/guide",
  ],
];

export function Commitments() {
  const { index, choice } = usePreview();
  return (
    <section
      id="commitments"
      className={css.principles}
      aria-labelledby="commitments-heading"
    >
      <div className={`${story.wrap} ${css.values}`}>
        <div className={css.terms}>
          <EmphasizedHeading
            as="h2"
            id="commitments-heading"
            before="What students can"
            emphasis="expect."
          />
          <p>
            Students choose what to pursue. Hosts decide whom to accept. We help
            make the options and application steps clear.
          </p>
        </div>
        <div
          className={`${story.interactive} ${css.list}`}
          role="group"
          aria-label="Read our seven commitments"
          style={{ "--definition-row": index + 2 } as CSSProperties}
        >
          {commitments.map(([title], position) => (
            <button
              type="button"
              key={title}
              {...choice(position, "values-pages")}
            >
              <span aria-hidden>0{position + 1}</span>
              {title}
              <ChevronRight size={20} aria-hidden />
            </button>
          ))}
          <Readout
            index={index}
            id="values-pages"
            className={`${story.interactive} ${css.definition}`}
          >
            {commitments.map(([title, description, art]) => (
              <div key={title}>
                <ObjectArt name={art} />
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </div>
            ))}
          </Readout>
        </div>
        <noscript>
          <dl>
            {commitments.map(([title, text]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </noscript>
        <div className={css.reportIssue}>
          <StoryLink href="/contact#general-support">
            Report a listing that needs an update
          </StoryLink>
        </div>
      </div>
    </section>
  );
}
