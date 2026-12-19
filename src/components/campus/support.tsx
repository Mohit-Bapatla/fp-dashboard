"use client";

import { ArrowDown, ArrowUpRight, HandHeart, Mail, Sprout } from "lucide-react";
import {
  GuideLink,
  SceneArt,
  usePreview,
  Readout,
  ExperienceArt,
  Still,
  GardenArt,
} from "./shared";
import * as React from "react";
import { siteConfig } from "@/lib/site-config";
import { CampusLink } from "./campus-link";

const supportTopics = [
  {
    label: "Grant",
    image: "letter",
    title: "Share a funding opportunity.",
    details:
      "Include the grant guidelines, eligibility rules and the date you need a response.",
    topic: "Grant opportunity",
    body: `I’d like to share a grant opportunity with Future Physicians.

Guidelines or link:
Eligibility:
Response date:`,
  },
  {
    label: "Sponsorship",
    image: "sponsor",
    title: "Sponsor a program or event.",
    details:
      "Tell us what you’d like to support and when. A sponsorship is separate from hosting a student placement.",
    topic: "Program sponsorship",
    body: `I’d like to discuss sponsorship with Future Physicians.

Program or event:
Timing:
Proposed support:`,
  },
  {
    label: "In-kind gift",
    image: "kit",
    title: "Offer time or materials.",
    details:
      "Describe the equipment, space, technology or expertise you could offer. Include the location and availability.",
    topic: "In-kind support",
    body: `I’d like to offer an in-kind contribution to Future Physicians.

What I can offer:
Location:
Availability:`,
  },
];

function SupportMail() {
  const { index, choice } = usePreview(),
    topic = supportTopics[index],
    mailto =
      siteConfig.mailto.fundraising.split("?")[0] +
      "?subject=" +
      encodeURIComponent(topic.topic + " for Future Physicians") +
      "&body=" +
      encodeURIComponent(topic.body);
  return (
    <section
      className="exp exp-mail"
      id="ways-to-help"
      aria-labelledby="exp-mail-title"
    >
      <div className="exp-inner">
        <article className="exp-post">
          <div className="exp-front">
            <p className="exp-tag">
              <HandHeart size={18} aria-hidden />
              Ways to help
            </p>
            <h2 id="exp-mail-title">
              {"What would you "}
              <em>like to give?</em>
            </h2>
            <p className="exp-prose">Pick a stamp to prepare an email.</p>
            <div
              className="exp-stamps"
              role="group"
              aria-label="Type of support"
            >
              {supportTopics.map((option, position) => (
                <button
                  key={option.image}
                  type="button"
                  {...choice(position, "exp-address")}
                >
                  <span>
                    <ExperienceArt name={option.image} />
                  </span>
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div id="exp-address" className="exp-address">
            <div className="exp-to">
              <span>To</span>
              <strong>FP Fundraising</strong>
            </div>
            <Readout index={index}>
              {supportTopics.map((option) => (
                <div key={option.label}>
                  <h3>{option.title}</h3>
                  <p>{option.details}</p>
                </div>
              ))}
            </Readout>
            <CampusLink className="exp-go" href={mailto}>
              <Mail aria-hidden size={17} />
              {"Draft "}
              {index === 2 ? "an" : "a"} {topic.label.toLowerCase()} email
            </CampusLink>
            <p className="exp-disclose">
              Opens your email app. You decide when to send.
            </p>
            <Still>
              {supportTopics.slice(1).map((option) => (
                <p key={option.image}>
                  <strong>{option.label}.</strong> {option.details}
                </p>
              ))}
            </Still>
          </div>
        </article>
        <div className="exp-offer">
          <div>
            <h3>Offering a program for students?</h3>
            <p>
              Ask outreach about hosting, teaching or providing a placement.
            </p>
          </div>
          <div>
            <CampusLink href="/partners" className="exp-plain">
              Explore program partnerships
            </CampusLink>
            <CampusLink
              href={siteConfig.mailto.partnerships}
              className="exp-plain"
            >
              {siteConfig.emails.partnerships}
            </CampusLink>
          </div>
        </div>
      </div>
    </section>
  );
}

function Greenhouse() {
  return (
    <div className="gd-glass">
      <div className="gd-house">
        <GardenArt
          name="greenhouse"
          sizes="(max-width: 790px) 92vw, (max-width: 1300px) 46vw, 534px"
          eager
        />
      </div>
      <article className="gd-ticket">
        <h2>Total revenue through HCB</h2>
        <div className="gd-result">
          <strong>$17,360.68</strong>
        </div>
        <p className="gd-verified">As of December 14, 2026 · Central time</p>
      </article>
    </div>
  );
}

const grants = [
  [
    "Research",
    "A first research experience.",
    "Help students discover research programs and check the requirements before applying.",
  ],
  [
    "Chapters",
    "A meeting at school.",
    "Equip a chapter with resources for peer workshops and service projects.",
  ],
  [
    "Events",
    "A conversation with a speaker.",
    "Help students hear from healthcare professionals and ask questions at an event.",
  ],
];

const sponsorships = [
  "Student programming",
  "Events",
  "Technology",
  "Chapter resources",
  "Opportunity development",
  "Outreach",
  "Participation support when applicable",
  "Program operations",
];

function Grants() {
  const { index, choice } = usePreview();
  return (
    <section
      id="grants"
      className="gd gd-space at-grants"
      aria-labelledby="grants-title"
    >
      <div className="gd-wrap">
        <div className="at-intro">
          <div>
            <p className="gd-label">
              <Sprout size={18} aria-hidden />
              {"Grants & sponsorship"}
            </p>
            <h2 id="grants-title">
              {"Where your support "}
              <em>can help.</em>
            </h2>
          </div>
          <p className="gd-lead">
            Help students find a first research experience, equip a school
            chapter or support a healthcare event.
          </p>
        </div>
        <div className="at-wing" data-room={index}>
          <SceneArt
            name="pavilion"
            sizes="(max-width:1150px) 95vw, 1050px"
            alt="An open model with a laboratory, a chapter meeting room and an auditorium."
          />
          <div
            className="at-wing-controls at-js"
            role="group"
            aria-label="Explore possible uses of support"
          >
            {grants.map(([label], position) => (
              <button
                key={label}
                type="button"
                {...choice(position, "use-details")}
              >
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="at-use" data-preview-panel={true}>
          <Readout id="use-details" className="at-js" index={index}>
            {grants.map(([label, title, description]) => (
              <div key={label}>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </Readout>
          <noscript>
            {grants.map(([label, title, description]) => (
              <div key={label}>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </noscript>
          <div className="at-fundraise">
            <p>
              Tell our fundraising team what you have in mind and any
              requirements for your gift.
            </p>
            <CampusLink href={siteConfig.mailto.fundraising} className="gd-go">
              <span>{siteConfig.emails.fundraising}</span>
              <ArrowUpRight size={17} aria-hidden />
            </CampusLink>
          </div>
        </div>
        <aside className="at-caveat" aria-labelledby="allowable-title">
          <h3 id="allowable-title">Where contributions can help</h3>
          <ul>
            {sponsorships.map((category) => (
              <li key={category}>{category}</li>
            ))}
          </ul>
          <p className="gd-note">
            Specific uses depend on the approved budget and any restrictions on
            the contribution.
          </p>
        </aside>
      </div>
    </section>
  );
}

export function Support() {
  return (
    <React.Fragment>
      <section
        id="progress"
        className="gd gd-giving"
        aria-labelledby="grow-title"
      >
        <div className="gd-wrap gd-growth">
          <div className="gd-ask">
            <p className="gd-label">
              <Sprout size={17} aria-hidden />
              Support Future Physicians
            </p>
            <h1 id="grow-title">
              {"Help students take "}
              <em>the first step.</em>
            </h1>
            <p className="gd-lead">
              Help a student find a lab, start a school chapter or hear from a
              healthcare professional.
            </p>
            <div className="gd-actions">
              <GuideLink href={siteConfig.links.donation} primary external>
                Donate via HCB
              </GuideLink>
              <CampusLink
                className="gd-alt"
                href={siteConfig.contact.fundraising.href}
              >
                Discuss sponsorship
                <Mail size={17} aria-hidden />
              </CampusLink>
            </div>
          </div>
          <Greenhouse />
          <div className="gd-counts">
            <p className="gd-note">
              This total includes donations and grants recorded through HCB.
            </p>
            <details>
              <summary>What this total includes</summary>
              <p>
                The total shown is a dated snapshot from HCB. This figure
                measures revenue over the life of the project. The wage funding
                facilitated through workforce partners is a separate measure.
              </p>
            </details>
            <div className="gd-actions">
              <CampusLink className="gd-link" href="#ways-to-help">
                Choose a way to help
                <ArrowDown aria-hidden size={16} />
              </CampusLink>
              <CampusLink className="gd-link" href="#donate">
                About donations
                <ArrowDown aria-hidden size={16} />
              </CampusLink>
            </div>
          </div>
        </div>
      </section>
      <SupportMail />
      <Grants />
      <section
        className="gd gd-space at-mail"
        id="donate"
        aria-labelledby="sponsor-title"
      >
        <div className="gd-wrap at-dispatch">
          <div className="at-send">
            <p className="gd-label">Donations</p>
            <h2 id="sponsor-title">
              {"Give through "}
              <em>HCB.</em>
            </h2>
            <p>{siteConfig.fiscalSponsor.relationship}</p>
            <CampusLink
              className="gd-go"
              href={siteConfig.links.donation}
              target="_blank"
              rel="noopener noreferrer"
            >
              {"Open the donation page "}
              <ArrowUpRight size={18} aria-hidden />
            </CampusLink>
          </div>
          <div className="at-gift">
            <ExperienceArt name="kit" />
          </div>
          <div className="at-stationery">
            <div className="at-postmark" aria-hidden="true">
              <Mail size={22} />
            </div>
            <h3>Fiscal sponsorship</h3>
            <p>{siteConfig.fiscalSponsor.donationNotice}</p>
            <GuideLink href="https://hcb.hackclub.com/branding" external>
              Review HCB fiscal-sponsorship information
            </GuideLink>
          </div>
        </div>
      </section>
    </React.Fragment>
  );
}
