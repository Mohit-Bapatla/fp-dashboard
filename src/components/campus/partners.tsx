"use client";

import { Check, LockKeyhole, Mail } from "lucide-react";
import {
  Intro,
  Closing,
  FieldNotes,
  usePreview,
  Readout,
  GardenArt,
  GuideLink,
  ObjectArt,
} from "./shared";
import * as React from "react";
import { siteConfig } from "@/lib/site-config";
import { CampusLink } from "./campus-link";
import {
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/marketing/page-shell";

const partnerRooms = [
  {
    name: "Clinical",
    art: "clinical",
    lead: "What can a student observe?",
    idea: "A clinic could invite students to shadow a clinician.",
    example:
      "Name the supervisor, the parts of a visit students may observe, and any consent, privacy or training requirements.",
  },
  {
    name: "Research",
    art: "research",
    lead: "What will students investigate?",
    idea: "A lab could offer a mentored literature review.",
    example:
      "Describe the research question, what students will produce, how often they’ll meet a mentor and which skills they’ll need.",
  },
  {
    name: "Service",
    art: "service-day",
    lead: "What does the community need?",
    idea: "A nonprofit could organize a supply drive.",
    example:
      "Explain the tasks on each shift, who supervises volunteers, what training is provided and how students can take part safely.",
  },
] as const;

function PartnerRooms() {
  const { index, choice } = usePreview();
  return (
    <section
      className="gd gd-rooms gd-space"
      id="steps"
      aria-labelledby="exp-host-head"
    >
      <div className="gd-wrap">
        <div className="gd-rooms-head">
          <div>
            <p className="gd-label">Partner inquiries</p>
            <h2 id="exp-host-head">
              {"Tell us what "}
              <em>you offer.</em>
            </h2>
          </div>
          <p>
            Choose a program type to see what to include. Hospitals, clinics,
            schools, labs, universities and community or workforce programs can
            all contact FP for review.
          </p>
        </div>
        <div className="gd-showcase">
          <div
            className="gd-rooms-rail gd-switch"
            role="group"
            aria-label="Choose a program focus"
          >
            {partnerRooms.map((room, position) => (
              <button
                key={room.name}
                type="button"
                {...choice(position, "host-example")}
              >
                <GardenArt
                  name={room.art}
                  sizes="(max-width: 680px) 30vw, (max-width: 1200px) 24vw, 290px"
                />
                <span>
                  {room.name}
                  <Check size={15} strokeWidth={3} aria-hidden />
                </span>
              </button>
            ))}
          </div>
          <article data-preview-panel={true} className="gd-room-detail">
            <Readout index={index} id="host-example" className="gd-switch">
              {partnerRooms.map((room) => (
                <div key={room.name} className="gd-room-copy">
                  <div>
                    <p className="gd-label">
                      {"Program · "}
                      {room.name}
                    </p>
                    <h3>{room.lead}</h3>
                  </div>
                  <p>
                    <strong>{room.idea}</strong> {room.example}
                  </p>
                </div>
              ))}
            </Readout>
            <noscript>
              {partnerRooms.map((room) => (
                <div key={room.name} className="gd-room-copy">
                  <h3>
                    {room.name}
                    {" · "}
                    {room.lead}
                  </h3>
                  <p>
                    {room.idea} {room.example}
                  </p>
                </div>
              ))}
            </noscript>
          </article>
        </div>
        <div className="gd-brief">
          <div>
            <p>
              Include your organization, location, dates, capacity, eligibility,
              deadline and application instructions.
            </p>
            <GuideLink href={siteConfig.contact.partnerships.href}>
              How to reach the partnerships team
            </GuideLink>
          </div>
          <CampusLink className="gd-go" href={siteConfig.mailto.partnerships}>
            <Mail size={17} aria-hidden />
            <span>
              Email outreach<small>{siteConfig.emails.partnerships}</small>
            </span>
          </CampusLink>
        </div>
      </div>
    </section>
  );
}

function Sharing() {
  return (
    <section
      className="gd gd-space gd-share"
      id="responsibilities"
      aria-labelledby="gd-host-title"
    >
      <div className="gd-wrap">
        <p className="gd-label">Program responsibilities</p>
        <h2 id="gd-host-title">
          {"Who does "}
          <em>what?</em>
        </h2>
        <div className="gd-passage">
          <div className="gd-crossing" aria-hidden>
            <ObjectArt name="hospital" />
            <svg
              viewBox="0 0 660 100"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden
            >
              <path
                d="M0 18C80 90 182 15 330 54C415 76 523 11 660 64"
                stroke="#d6ac6f"
                strokeWidth="12"
              />
              <path
                d="M0 18C80 90 182 15 330 54C415 76 523 11 660 64"
                stroke="#835529"
                strokeDasharray="8 6"
                strokeWidth="2"
              />
            </svg>
            <ObjectArt name="bridge" />
            <ObjectArt name="school" />
          </div>
          <div className="gd-sides">
            <article>
              <h3>Your team</h3>
              <p>
                Set eligibility, supervision and safety requirements. Decide
                whom to accept and keep students informed of changes.
              </p>
              <p>
                Track applications, offers and confirmed placements separately.
                An offer alone doesn’t confirm a placement.
              </p>
            </article>
            <article>
              <h3>Future Physicians</h3>
              <p>
                We review your organization and proposal before approving
                access. We check the source, eligibility, deadline and
                application process before publishing.
              </p>
              <p>
                An inquiry doesn’t guarantee publication, applicant numbers,
                interviews or placements.
              </p>
            </article>
          </div>
        </div>
        <div className="gd-shared">
          <LockKeyhole size={23} aria-hidden />
          <p>
            <strong>Student profiles stay private.</strong>
            {
              " Partners can see only the information authorized for their own opportunity and workflow."
            }
          </p>
          <GuideLink href="/privacy">
            How we handle student information
          </GuideLink>
        </div>
      </div>
    </section>
  );
}

export function Partners() {
  return (
    <React.Fragment>
      <Intro
        actions={
          <React.Fragment>
            <CampusLink
              className={primaryButtonClass}
              href={siteConfig.contact.partnerships.href}
            >
              Contact our outreach team
              <Mail aria-hidden="true" className="size-4" />
            </CampusLink>
            <CampusLink
              className={secondaryButtonClass}
              href="/sign-in?redirect_url=%2Fdashboard%2Fpartner"
            >
              Partner sign in
            </CampusLink>
          </React.Fragment>
        }
        art="hospital"
        eyebrow="FP Discover · Program partners"
        title={
          <React.Fragment>
            {"Offer a "}
            <em>student program.</em>
          </React.Fragment>
        }
        description="Reach students looking for clinical, research or service experience. List for free on FP Discover and keep your own application process."
        note={
          <React.Fragment>
            <CampusLink href="#claim">Manage an existing listing →</CampusLink>
          </React.Fragment>
        }
      />
      <section
        id="claim"
        className="gd gd-space scroll-mt-24"
        aria-labelledby="claim-title"
      >
        <div className="gd-wrap">
          <p className="gd-label">For authorized representatives</p>
          <h2 id="claim-title">
            Manage your <em>program.</em>
          </h2>
          <div className="mt-6 grid gap-7 md:grid-cols-2">
            <div>
              <h3 className="font-display text-3xl">Already listed?</h3>
              <p className="my-4 max-w-prose leading-7">
                Sign in with a work email and enter your organization’s name as
                listed. Request a review of your role. FP checks your authority
                with the institution before granting access. A public listing
                alone doesn’t establish a partnership.
              </p>
              <CampusLink
                href="/partner-onboarding"
                className={primaryButtonClass}
              >
                Request organization access
              </CampusLink>
            </div>
            <div>
              <h3 className="font-display text-3xl">New to FP Discover?</h3>
              <p className="my-4 max-w-prose leading-7">
                Set up a private workspace, draft requirements and deadlines,
                then submit your program for review. Once approved, you can
                track application totals and close or archive finished programs.
              </p>
              <CampusLink
                href="/sign-up?redirect_url=%2Fpartner-onboarding"
                className={secondaryButtonClass}
              >
                Create a workspace
              </CampusLink>
            </div>
          </div>
        </div>
      </section>
      <PartnerRooms />
      <Sharing />
      <FieldNotes partner={true} />
      <Closing
        actions={
          <React.Fragment>
            <CampusLink
              className={secondaryButtonClass}
              href={siteConfig.contact.partnerships.href}
            >
              Contact our outreach team
              <Mail aria-hidden="true" className="size-4" />
            </CampusLink>
            <CampusLink
              className={secondaryButtonClass}
              href="/sign-in?redirect_url=%2Fdashboard%2Fpartner"
            >
              Already approved? Sign in
            </CampusLink>
          </React.Fragment>
        }
        description="Include your organization, the experience you offer, who can apply and the dates you have in mind."
        eyebrow="Partnership inquiries"
        title="Tell us about your program."
      />
    </React.Fragment>
  );
}
