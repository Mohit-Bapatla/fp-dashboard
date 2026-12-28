"use client";

import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { Check } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { SceneArt } from "./artwork";
import { Readout, usePreview } from "./preview";
import { StoryLink } from "./story-link";
import { budgetNote, supportPrograms } from "./support-programs";
import story from "./public-story.module.css";
import css from "./sponsors.module.css";

function SponsorBrief({
  program,
}: {
  program: (typeof supportPrograms)[number];
}) {
  const body = `Hello Future Physicians,

Our organization is interested in supporting ${program.subject.toLowerCase()}. ${program.question}

Organization and contact:
Proposed support:
Timing:
Restrictions or reporting requirements:
`;
  const mailto =
    siteConfig.mailto.fundraising.split("?")[0] +
    "?subject=" +
    encodeURIComponent("Future Physicians sponsorship — " + program.subject) +
    "&body=" +
    encodeURIComponent(body);
  return (
    <div className={css.brief}>
      <div>
        <h2>{program.title}</h2>
        <p>{program.need}</p>
        <StoryLink href={program.href}>{program.action}</StoryLink>
      </div>
      <div className={css.question}>
        <span className={css.example}>Sample inquiry</span>
        <h3>“{program.question}”</h3>
        <StoryLink primary href={mailto}>
          Draft an inquiry
        </StoryLink>
        <p className={story.note}>
          Opens your email app. You decide when to send.
        </p>
      </div>
    </div>
  );
}

export function SponsorPavilion() {
  const { index, choice } = usePreview();
  return (
    <section className={css.pavilion} aria-labelledby="sponsorship-title">
      <div className={`${story.dark} ${css.evening}`}>
        <div className={`${story.wrap} ${css.sponsorTitle}`}>
          <EmphasizedHeading
            as="h1"
            id="sponsorship-title"
            before="Sponsor"
            emphasis="a program."
          />
          <p className={story.lead}>
            Explore how your organization could help students take their first
            steps in healthcare.
          </p>
          <StoryLink href={siteConfig.contact.fundraising.href}>
            Contact fundraising
          </StoryLink>
        </div>
        <div className={`${story.wrap} ${css.model}`}>
          <picture className="contents">
            <source
              type="image/avif"
              media="(max-width: 470px)"
              srcSet="/model/compact/pavilion.avif"
            />
            <source
              media="(max-width: 470px)"
              srcSet="/model/atelier/pavilion-sm.webp"
            />
            <SceneArt
              name="pavilion"
              sizes="(max-width: 700px) 96vw, (max-width: 1300px) 85vw, 1110px"
              alt="A model opens to reveal a lab, a chapter meeting room and an auditorium."
              eager
            />
          </picture>
          <div
            className={`${story.interactive} ${css.rooms}`}
            role="group"
            aria-label="Choose a program to sponsor"
          >
            {supportPrograms.map(({ name }, position) => (
              <button
                key={name}
                type="button"
                {...choice(position, "sponsor-brief")}
                // Crossing another option en route to the link must not change the email draft.
                onPointerMove={undefined}
              >
                <span>
                  {index === position && (
                    <Check size={17} strokeWidth={3} aria-hidden />
                  )}
                  {name}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className={`${story.wrap} ${css.briefArea}`}>
        <Readout className={story.interactive} id="sponsor-brief" index={index}>
          {supportPrograms.map((program) => (
            <SponsorBrief key={program.name} program={program} />
          ))}
        </Readout>
        <noscript>
          {supportPrograms.map((program) => (
            <SponsorBrief key={program.name} program={program} />
          ))}
        </noscript>
        <p className={`${story.note} ${css.budget}`}>{budgetNote}</p>
      </div>
    </section>
  );
}
