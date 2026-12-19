"use client";

import { ArrowUpRight, BookOpen, Compass } from "lucide-react";
import {
  Closing,
  GuideLink,
  SceneArt,
  usePreview,
  Readout,
  ObjectArt,
} from "./shared";
import * as React from "react";
import { CampusLink } from "./campus-link";
import { ModelImage } from "./model-image";
import { photos } from "./photos";
import {
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/marketing/page-shell";

function Photo({
  photo,
  eager = false,
}: {
  photo: keyof typeof photos;
  eager?: boolean;
}) {
  const details = photos[photo];
  return (
    <figure className="fp-photo-frame">
      <ModelImage
        src={"/model/" + photo + ".webp"}
        width={details.width}
        height={details.height}
        alt={details.alt}
        decoding="async"
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : void 0}
      />
      <figcaption>
        {"Illustrative photo · "}
        {details.photographer}
      </figcaption>
    </figure>
  );
}

const routes = [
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

function Routes() {
  const { index, choice, show } = usePreview();
  return (
    <section
      id="pathways"
      className="gd gd-space at-routes"
      aria-labelledby="path-heading"
    >
      <div className="gd-wrap at-paths">
        <div className="at-paths-intro">
          <p className="gd-label">
            <Compass size={17} aria-hidden />
            How it works
          </p>
          <h2 id="path-heading">
            {"Different ways to explore "}
            <em>healthcare.</em>
          </h2>
          <p className="gd-lead">
            Learn on your own, bring a classmate or offer students a place to
            learn. Each path starts with a different question.
          </p>
        </div>
        <div className="at-signpost">
          <div className="at-fork">
            <SceneArt
              name="junction"
              sizes="(max-width:720px) 95vw, (max-width:900px) 690px, (max-width:1250px) 52vw, 684px"
              alt="Three paths lead to a field guide, a school and a hospital."
            />
            <div
              role="group"
              className="at-stops at-js"
              aria-label="Preview a path"
            >
              {routes.map(([label], position) => (
                <button
                  key={label}
                  type="button"
                  aria-label={"Preview " + label}
                  {...choice(position, "path-story")}
                >
                  <span>{position + 1}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="at-arrows">
            {routes.map(([label, href], position) => (
              <CampusLink
                key={href}
                href={href}
                data-picked={index === position}
                onPointerMove={(event) => {
                  if (
                    event.pointerType !== "touch" &&
                    !event.buttons &&
                    position !== index
                  )
                    show(position);
                }}
                onFocus={() => show(position)}
              >
                <span aria-hidden="true">{position + 1}</span>
                {label}
                <ArrowUpRight size={16} aria-hidden />
              </CampusLink>
            ))}
          </div>
        </div>
        <div className="at-path-story" data-preview-panel={true}>
          <Readout id="path-story" className="at-js" index={index}>
            {routes.map(([label, , heading, description], position) => (
              <div key={label}>
                <div className="at-question">
                  <span aria-hidden="true">{position + 1}</span>
                  <h3>{heading}</h3>
                </div>
                <p>{description}</p>
              </div>
            ))}
          </Readout>
          <noscript>
            {routes.map(([label, href, heading, description]) => (
              <div key={label}>
                <h3>{heading}</h3>
                <p>{description}</p>
                <GuideLink href={href}>{label}</GuideLink>
              </div>
            ))}
          </noscript>
        </div>
      </div>
    </section>
  );
}

const commitments = [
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
    "Protect student information and respect each program’s real requirements.",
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

function Commitments() {
  const { index, choice } = usePreview();
  return (
    <section
      id="commitments"
      className="gd gd-space at-commitments"
      aria-labelledby="commitments-heading"
    >
      <div className="gd-wrap">
        <header className="at-values-heading">
          <p className="gd-label">Our values</p>
          <h2 id="commitments-heading">
            {"What students "}
            <em>can expect.</em>
          </h2>
          <p className="gd-lead">
            Students choose what to pursue. Program hosts decide whom to accept.
            We help make the options and application steps clear.
          </p>
        </header>
        <div className="at-volume">
          <div className="at-contents">
            <h3 id="values-heading">
              <BookOpen size={20} aria-hidden />
              Read our seven commitments
            </h3>
            <div
              className="at-page-tabs at-js"
              role="group"
              aria-labelledby="values-heading"
            >
              {commitments.map(([title, , shortLabel], position) => (
                <button
                  key={title}
                  type="button"
                  {...choice(position, "values-pages")}
                  aria-label={title}
                >
                  <span aria-hidden="true">0{position + 1}</span>
                  <b>{title}</b>
                  <strong>{shortLabel}</strong>
                </button>
              ))}
            </div>
            <noscript>
              <dl>
                {commitments.map(([title, description]) => (
                  <div key={title}>
                    <dt>{title}</dt>
                    <dd>{description}</dd>
                  </div>
                ))}
              </dl>
            </noscript>
          </div>
          <Readout id="values-pages" className="at-pages at-js" index={index}>
            {commitments.map(([title, description, , art], position) => (
              <div key={title} className="at-leaf">
                <span className="at-ribbon" aria-hidden="true">
                  0{position + 1}
                </span>
                <div className="at-drawing">
                  <ObjectArt name={art} />
                </div>
                <h4>{title}</h4>
                <p>{description}</p>
              </div>
            ))}
          </Readout>
        </div>
        <GuideLink href="/contact#general-support">
          Report a listing that needs an update
        </GuideLink>
      </div>
    </section>
  );
}

export function About() {
  return (
    <React.Fragment>
      <section
        id="our-story"
        className="gd at-preface"
        aria-labelledby="start-heading"
      >
        <div className="gd-wrap at-preface-inner">
          <div className="at-title">
            <p className="gd-label">About Future Physicians</p>
            <h1 id="start-heading">
              {"Where can I "}
              <em>start?</em>
            </h1>
          </div>
          <div className="at-lawn">
            <Photo photo="lawn" eager />
            <SceneArt
              name="crossing"
              sizes="(max-width:600px) 96vw, (max-width:850px) 580px, (max-width:1220px) 51vw, 660px"
              eager
            />
          </div>
          <div className="at-preface-copy">
            <p>
              You might know you want to help in a hospital. It’s harder to know
              which teams welcome students and how to apply.
            </p>
            <p>
              Future Physicians brings healthcare opportunities together so you
              can explore careers, compare requirements and learn with other
              students.
            </p>
            <div className="gd-actions">
              <GuideLink href="/programs" primary>
                What we do
              </GuideLink>
              <CampusLink className="gd-alt" href="/impact">
                See our impact
              </CampusLink>
            </div>
          </div>
        </div>
      </section>
      <Routes />
      <Commitments />
      <Closing
        eyebrow="Our work"
        title="What does access look like?"
        description="See how we count participation, how partners support students and what happened at our Global Healthcare Seminar."
        actions={
          <React.Fragment>
            <CampusLink className={primaryButtonClass} href="/impact">
              View impact
            </CampusLink>
            <CampusLink className={secondaryButtonClass} href="/contact">
              Contact Future Physicians
            </CampusLink>
          </React.Fragment>
        }
      />
    </React.Fragment>
  );
}
