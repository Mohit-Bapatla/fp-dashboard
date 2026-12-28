import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { seminar, siteConfig } from "@/lib/site-config";
import { ExperienceArt } from "./artwork";
import { destinations } from "./content";
import { SponsorPavilion } from "./sponsor-pavilion";
import { StoryAddress, StoryLink } from "./story-link";
import story from "./public-story.module.css";
import css from "./sponsors.module.css";

function SeminarReport() {
  const questions = seminar.metrics.find(
    ({ label }) => label === "Audience questions",
  );
  return (
    <section
      id="seminar-report"
      className={css.seminar}
      aria-labelledby="seminar-heading"
    >
      <div className={`${story.wrap} ${css.report}`}>
        <div>
          <p className={css.dated}>
            Past event · Global Healthcare Seminar ·{" "}
            <time dateTime={seminar.isoDate}>{seminar.date}</time>
          </p>
          <EmphasizedHeading
            as="h2"
            id="seminar-heading"
            before="What happens when students get the"
            emphasis="microphone?"
          />
          <p>
            Students heard from healthcare professionals and asked about careers
            in medicine at the Future Physicians Global Healthcare Seminar.
          </p>
          <StoryLink href={destinations.seminar}>
            View the recap and recording
          </StoryLink>
        </div>
        <div className={css.microphone}>
          <ExperienceArt name="mic" />
          {questions && (
            <p>
              <strong>{questions.value}</strong>
              {questions.label} submitted
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function SponsorContact() {
  return (
    <section
      id="inquiries"
      className={`${story.wrap} ${css.inquiries}`}
      aria-labelledby="inquire-heading"
    >
      <div className={css.contact}>
        <EmphasizedHeading
          as="h2"
          id="inquire-heading"
          before="Bring us"
          emphasis="your idea."
        />
        <p>
          Tell our fundraising team what your organization would like to
          support, how you can help and when you’d like to begin.
        </p>
        <StoryAddress office="fundraising" />
      </div>
      <dl>
        <div>
          <dt>Sponsorship</dt>
          <dd>
            Include the program you have in mind, the support you’re considering
            and any restrictions or reporting requirements.
          </dd>
        </div>
        <div>
          <dt>Grant</dt>
          <dd>
            Share the funding guidelines, eligibility criteria and response
            deadline.
          </dd>
        </div>
        <div>
          <dt>In-kind gift</dt>
          <dd>
            Describe the materials, space, technology or expertise you could
            offer. Include the location and availability.
          </dd>
        </div>
      </dl>
      <div className={css.disclosure}>
        <p>{siteConfig.fiscalSponsor.relationship}</p>
        <nav aria-label="Learn more about Future Physicians">
          <StoryLink href="/impact">Read our impact report</StoryLink>
          <StoryLink href="/support#progress">
            See fundraising progress
          </StoryLink>
          <StoryLink href="/partners">Host a student program</StoryLink>
        </nav>
      </div>
    </section>
  );
}

export function Sponsors() {
  return (
    <div className={`fp-studio ${story.page}`}>
      <SponsorPavilion />
      <SeminarReport />
      <SponsorContact />
    </div>
  );
}
