"use client";

import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { siteConfig } from "@/lib/site-config";
import { ExperienceArt } from "./artwork";
import { Readout, usePreview } from "./preview";
import { StoryAddress, StoryLink } from "./story-link";
import { budgetNote, possibleUses, supportPrograms } from "./support-programs";
import story from "./public-story.module.css";
import css from "./support.module.css";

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

function draftInquiry(topic: (typeof supportTopics)[number]) {
  return (
    siteConfig.mailto.fundraising.split("?")[0] +
    "?subject=" +
    encodeURIComponent(topic.topic + " for Future Physicians") +
    "&body=" +
    encodeURIComponent(topic.body)
  );
}

export function SupportMail() {
  const { index, choice } = usePreview();
  const topic = supportTopics[index];
  return (
    <section
      id="ways-to-help"
      className={`${story.wrap} ${css.mail}`}
      aria-labelledby="exp-mail-title"
    >
      <div>
        <EmphasizedHeading
          as="h2"
          id="exp-mail-title"
          before="Write to our"
          emphasis="fundraising team."
        />
        <p className={story.interactive}>Pick a stamp to prepare an email.</p>
        <div
          className={`${css.stamps} ${story.interactive}`}
          role="group"
          aria-label="Type of support"
        >
          {supportTopics.map((option, position) => (
            <button
              key={option.image}
              type="button"
              {...choice(position, "exp-address")}
              // Crossing another option en route to the link must not change the email draft.
              onPointerMove={undefined}
            >
              <span>
                <ExperienceArt name={option.image} />
              </span>
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div id="exp-address" className={css.letter}>
        <div className={story.interactive}>
          <p className={css.to}>
            To <strong>FP Fundraising</strong>
          </p>
          <Readout index={index}>
            {supportTopics.map((option) => (
              <div key={option.label}>
                <h3>{option.title}</h3>
                <p>{option.details}</p>
              </div>
            ))}
          </Readout>
          <StoryLink href={draftInquiry(topic)} primary>
            Draft {index === 2 ? "an" : "a"} {topic.label.toLowerCase()} email
          </StoryLink>
        </div>
        <noscript>
          {supportTopics.map((option) => (
            <div key={option.label}>
              <h3>{option.title}</h3>
              <p>{option.details}</p>
              <StoryLink href={draftInquiry(option)}>{option.topic}</StoryLink>
            </div>
          ))}
        </noscript>
        <p className={story.note}>
          Opens your email app. You decide when to send.
        </p>
      </div>
    </section>
  );
}

export function Grants() {
  const { index, choice } = usePreview();
  return (
    <section
      id="grants"
      aria-labelledby="grants-title"
      className={`${story.dark} ${css.grants}`}
    >
      <div className={`${story.wrap} ${css.uses}`}>
        <div>
          <EmphasizedHeading
            as="h2"
            id="grants-title"
            before="What could a gift"
            emphasis="support?"
          />
          <div
            className={`${story.interactive} ${css.categories}`}
            role="group"
            aria-label="Explore possible uses of support"
          >
            {supportPrograms.map(({ name }, position) => (
              <button
                key={name}
                type="button"
                {...choice(position, "use-details")}
              >
                {name}
              </button>
            ))}
          </div>
          <Readout
            className={`${story.interactive} ${css.useNote}`}
            id="use-details"
            index={index}
          >
            {supportPrograms.map(({ title, use }) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>{use}</p>
              </div>
            ))}
          </Readout>
          <noscript>
            <dl>
              {supportPrograms.map(({ title, use }) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{use}</dd>
                </div>
              ))}
            </dl>
          </noscript>
        </div>
        <div className={css.funding}>
          <h3>Grants and sponsorship</h3>
          <p>
            Tell us about your organization’s priorities, timing and any
            restrictions on your gift.
          </p>
          <StoryLink href="/sponsors" primary>
            Explore sponsorship
          </StoryLink>
          <StoryAddress office="fundraising" />
        </div>
        <div className={css.scope}>
          <p>{budgetNote}</p>
          <details>
            <summary>View all uses of support</summary>
            <ul>
              {possibleUses.map((use) => (
                <li key={use}>{use}</li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </section>
  );
}
