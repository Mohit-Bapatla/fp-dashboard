"use client";

import { ArrowRight } from "lucide-react";
import {
  Intro,
  Closing,
  impactDate,
  ObjectArt,
  GuideLink,
  destinations,
  impactSources,
  milestones,
  audienceMetrics,
} from "./shared";
import * as React from "react";
import { seminar } from "@/lib/site-config";
import { CampusLink } from "./campus-link";
import {
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/marketing/page-shell";

const trail = [
  {
    value: impactSources[0].value,
    label: impactSources[0].label,
    art: "bag",
    note: "Students explored healthcare through FP programs, from finding a listing to joining a school chapter.",
    href: destinations.students,
    action: "Explore student pathways",
  },
  {
    value: "200",
    label: "Verified opportunities listed",
    art: "scope",
    note: "FP reviewed the listings. Eligibility, deadlines and availability can change, so check the provider’s page.",
    href: milestones[0].href,
    action: milestones[0].action,
  },
  {
    value: impactSources[1].value,
    label: "Youth-intern wage funding",
    art: "bridge",
    note: "This figure covers documented or approved wage funding facilitated through partner programs. FP supervised about 300 youth interns. FP did not raise these funds or pay interns directly.",
    href: milestones[1].href,
    action: milestones[1].action,
  },
  {
    value: "20K",
    label: "Combined audience",
    art: "experience/letter",
    note: "FP’s estimate adds TikTok, LinkedIn and Instagram followers to newsletter subscribers. One person can appear on multiple channels.",
    href: milestones[3].href,
    action: milestones[3].action,
  },
];

function ImpactTrail() {
  return (
    <section
      className="gd gd-trail gd-space"
      id="organization-impact"
      aria-labelledby="gd-impact-report"
    >
      <div className="gd-wrap">
        <p className="gd-label">
          {"FP team report · "}
          {impactDate}
        </p>
        <h2 id="gd-impact-report">
          {"Students, opportunities "}
          <em>and support.</em>
        </h2>
        <ol className="gd-path">
          {trail.map((metric, position) => (
            <li key={metric.label}>
              <div className="gd-model-stop">
                <svg
                  className="gd-track"
                  width="100"
                  height="100"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-hidden
                >
                  <g className="gd-east">
                    <path d="M0 50C14 50 24 28 50 28S86 50 100 50" />
                    <path d="M0 50C14 50 24 28 50 28S86 50 100 50" />
                  </g>
                  <g className="gd-south">
                    <path d="M50 0C50 16 23 22 23 50S50 84 50 100" />
                    <path d="M50 0C50 16 23 22 23 50S50 84 50 100" />
                  </g>
                </svg>
                <ObjectArt name={metric.art} />
              </div>
              <div className="gd-report-entry">
                <h3>
                  <strong>{metric.value}</strong>
                  <span>{metric.label}</span>
                </h3>
                <p>{metric.note}</p>
                <GuideLink href={metric.href} external={position === 3}>
                  {metric.action}
                </GuideLink>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function EventReach() {
  return (
    <section
      className="gd gd-event gd-space"
      id="seminar-impact"
      aria-labelledby="gd-seminar-title"
    >
      <div className="gd-wrap">
        <div className="gd-ticket-head">
          <div>
            <p className="gd-label">
              Completed event ·{" "}
              <time dateTime={seminar.isoDate}>{seminar.date}</time>
            </p>
            <h2 id="gd-seminar-title">
              {"Global Healthcare "}
              <em>Seminar</em>
            </h2>
            <p>
              Students asked healthcare professionals about careers in medicine.
              FP reported these figures for the seminar.
            </p>
            <GuideLink primary href={destinations.seminar}>
              View the seminar recap
            </GuideLink>
          </div>
          <div className="gd-stage">
            <ObjectArt name="experience/sponsor" />
          </div>
        </div>
        <div className="gd-audience-counts">
          {audienceMetrics.map((metric) => (
            <article key={metric.label}>
              <h3>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </h3>
              <p>{metric.definition}</p>
            </article>
          ))}
        </div>
        <CampusLink className="gd-link" href={destinations.events}>
          Explore all events
          <ArrowRight size={17} aria-hidden />
        </CampusLink>
      </div>
    </section>
  );
}

export function Impact() {
  return (
    <React.Fragment>
      <Intro
        actions={
          <React.Fragment>
            <CampusLink
              className={primaryButtonClass}
              href="#organization-impact"
            >
              View the impact snapshot
              <ArrowRight aria-hidden="true" className="size-4" />
            </CampusLink>
            <CampusLink className={secondaryButtonClass} href="/support">
              View grants and support
            </CampusLink>
          </React.Fragment>
        }
        art="beacon"
        eyebrow="Our impact"
        title={
          <React.Fragment>
            {"Healthcare within "}
            <em>reach.</em>
          </React.Fragment>
        }
        description="Follow the path from looking for a first opportunity to getting support through a workforce program."
        note={
          <CampusLink href="/#impact">
            Explore the November 2026 impact mural →
          </CampusLink>
        }
      />
      <ImpactTrail />
      <EventReach />
      <Closing
        actions={
          <React.Fragment>
            <CampusLink className={secondaryButtonClass} href="/support">
              Support the work
            </CampusLink>
            <CampusLink className={secondaryButtonClass} href="/partners">
              Explore partnership
            </CampusLink>
          </React.Fragment>
        }
        description="Support student programs or work with Future Physicians to create clear, responsible pathways into healthcare."
        eyebrow="Build the next chapter"
        title="Help expand the next set of opportunities."
      />
    </React.Fragment>
  );
}
