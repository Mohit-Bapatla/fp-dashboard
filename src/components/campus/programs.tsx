"use client";

import { ArrowDown, ArrowRight } from "lucide-react";
import { Miniature, Closing, destinations, programs } from "./shared";
import * as React from "react";
import { CampusLink } from "./campus-link";
import {
  primaryButtonClass,
  secondaryButtonClass,
  MarketingContainer,
} from "@/components/marketing/page-shell";

const programRows = [
  {
    art: "scope",
    advice:
      "Compare the host, dates, education level and application method. A verified listing alone does not establish an FP partnership.",
  },
  {
    art: "school",
    advice:
      "Ask FP about a group at your school or submit a request to start a new chapter. FP reviews each new chapter.",
  },
  {
    art: "stage",
    advice:
      "The September 2025 session is available as a recording. Visit Events for future announcements.",
  },
  {
    art: "bag",
    advice:
      "These were supervised FP assignments through workforce programs. For opportunities with other hosts, check the internship directory.",
  },
] as const;

export function Programs() {
  return (
    <React.Fragment>
      <div className="fp-program-intro">
        <MarketingContainer>
          <p className="fp-kicker">Programs</p>
          <h1>
            {"How would you like "}
            <em>to learn?</em>
          </h1>
          <p>
            Explore a role with a healthcare provider, meet students at your
            school or hear directly from professionals.
          </p>
          <nav aria-label="Jump to a program" className="fp-program-nav">
            {programs.map((program, index) => (
              <CampusLink key={program.id} href={"#" + program.id}>
                <span>0{index + 1}</span>
                {program.name}
                <ArrowDown aria-hidden="true" size={16} />
              </CampusLink>
            ))}
          </nav>
        </MarketingContainer>
      </div>
      <MarketingContainer className="fp-programs">
        {programs.map((program, index) => (
          <section
            key={program.id}
            id={program.id}
            tabIndex={-1}
            aria-labelledby={"program-" + program.id}
            className="fp-program-row"
          >
            <div className="fp-object">
              <Miniature art={programRows[index].art} />
            </div>
            <div className="fp-program-heading">
              <p className="fp-kicker">
                0{index + 1}
                {" · "}
                {program.kind}
              </p>
              <h2 id={"program-" + program.id}>{program.title}</h2>
            </div>
            <div className="fp-program-copy">
              <p>{program.description}</p>
              <p>{programRows[index].advice}</p>
              <div className="fp-next">
                <CampusLink className={primaryButtonClass} href={program.href}>
                  {program.action}
                  <ArrowRight aria-hidden="true" size={18} />
                </CampusLink>
                {index === 2 && (
                  <CampusLink className={secondaryButtonClass} href="/events">
                    All events
                  </CampusLink>
                )}
                {index === 3 && (
                  <CampusLink
                    className={secondaryButtonClass}
                    href={destinations.internship}
                  >
                    Other internships
                  </CampusLink>
                )}
              </div>
            </div>
          </section>
        ))}
      </MarketingContainer>
      <Closing
        eyebrow="For organizations"
        title="Have a program to share?"
        description="Discuss a placement with the outreach team or explore how your organization could support student access."
        actions={
          <React.Fragment>
            <CampusLink className={primaryButtonClass} href="/partners">
              Offer a program
            </CampusLink>
            <CampusLink className={secondaryButtonClass} href="/support">
              Support FP
            </CampusLink>
          </React.Fragment>
        }
      />
    </React.Fragment>
  );
}
