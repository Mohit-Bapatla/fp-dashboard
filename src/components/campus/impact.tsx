import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { ArrowDown } from "lucide-react";
import { seminar } from "@/lib/site-config";
import { ExperienceArt, GardenArt } from "./artwork";
import { CampusLink } from "./campus-link";
import {
  audienceMetrics,
  destinations,
  impactDate,
  impactSources,
  milestones,
} from "./content";
import { StoryLink } from "./story-link";
import story from "./public-story.module.css";
import css from "./impact.module.css";

// The site report and the live, filterable directory describe different
// populations. Keep the report's historical totals with their period.
const measures = [
  {
    value: "200",
    label: `Verified opportunities listed by ${impactDate}`,
    note: "FP reviewed these listings by the time of this report. Availability, deadlines and requirements can change. Always check the provider’s page.",
    link: milestones[0],
  },
  {
    value: impactSources[1].value,
    label: milestones[1].title,
    note: "This figure covers documented or approved wage funding facilitated through workforce partners. FP supervised about 300 youth interns. FP did not raise these funds or pay interns directly.",
    link: milestones[1],
  },
  {
    value: "20K",
    label: `Estimated combined audience in ${impactDate}`,
    note: "This estimate adds TikTok, LinkedIn and Instagram followers to newsletter subscribers. One person can appear on multiple channels.",
    link: milestones[3],
  },
];

function ImpactReport() {
  const students = impactSources[0];
  return (
    <section
      className={css.report}
      id="organization-impact"
      aria-labelledby="gd-impact-report"
    >
      <div className={css.lead}>
        <div className={story.wrap}>
          <header className={css.mast}>
            <EmphasizedHeading
              as="h1"
              id="gd-impact-report"
              before="Our"
              emphasis="impact."
            />
            <p>FP team report · {impactDate}</p>
          </header>
          <div className={css.students}>
            <h2>
              <strong>{students.value}</strong>
              <span>{students.label}</span>
            </h2>
            <div>
              <p className={story.lead}>
                Students explored healthcare through Future Physicians, from
                finding their first opportunity to joining a chapter at school.
              </p>
              <StoryLink href={destinations.students}>
                Explore student pathways
              </StoryLink>
            </div>
          </div>
        </div>
        <div className={css.landscape}>
          <picture className="contents">
            <source
              type="image/avif"
              media="(max-width: 470px)"
              srcSet="/model/compact/almanac.avif"
            />
            <source
              media="(max-width: 470px)"
              srcSet="/model/garden/almanac-sm.webp"
            />
            <GardenArt name="almanac" sizes="100vw" eager />
          </picture>
        </div>
      </div>
      <div className={story.wrap}>
        <div className={css.index}>
          <StoryLink href="/#impact">Explore the {impactDate} mural</StoryLink>
          <CampusLink href="#seminar-impact">
            Jump to the seminar report <ArrowDown size={17} aria-hidden />
          </CampusLink>
        </div>
        <div className={css.figures}>
          {measures.map(({ value, label, note, link }) => (
            <div key={label}>
              <h2>
                <strong>{value}</strong>
                <span>{label}</span>
                {link.id === "funding" && (
                  <small className={css.channel}>
                    Through workforce partners
                  </small>
                )}
              </h2>
              <div>
                <p>{note}</p>
                <StoryLink
                  href={link.href}
                  external={link.href.startsWith("https://")}
                >
                  {link.action}
                </StoryLink>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function EventReach() {
  const attendees = seminar.metrics.find(
    ({ label }) => label === "Live attendees",
  );
  return (
    <section
      id="seminar-impact"
      className={`${story.dark} ${css.event}`}
      aria-labelledby="gd-seminar-title"
    >
      <div className={`${story.wrap} ${css.seminar}`}>
        <div className={css.recap}>
          <p>
            Completed event ·{" "}
            <time dateTime={seminar.isoDate}>{seminar.date}</time>
          </p>
          <EmphasizedHeading
            as="h2"
            id="gd-seminar-title"
            before="Global Healthcare"
            emphasis="Seminar"
          />
          <p>
            Students asked healthcare professionals about careers in medicine.
            FP reported these figures for the seminar.
          </p>
          <div className={story.actions}>
            <StoryLink href={destinations.seminar} primary>
              View the recap and recording
            </StoryLink>
            <StoryLink href={destinations.events}>Explore all events</StoryLink>
          </div>
        </div>
        <div className={css.stage}>
          <ExperienceArt name="sponsor" />
        </div>
        <dl className={css.results}>
          {audienceMetrics.map(({ label, value, definition }) => (
            <div key={label}>
              <dt>
                <strong>{value}</strong>
                {label}
              </dt>
              <dd>{definition}</dd>
            </div>
          ))}
        </dl>
        {attendees && (
          <details className={css.explain}>
            <summary>How did live attendance differ from peak viewers?</summary>
            <p>
              {attendees.value} people attended the live seminar according to
              the event report. The peak viewer count reflects the largest
              number watching at the same time. A registration records a
              sign-up, whether or not the person attended.
            </p>
          </details>
        )}
      </div>
    </section>
  );
}

export function Impact() {
  return (
    <div className={`fp-studio ${story.page}`}>
      <ImpactReport />
      <EventReach />
      <aside className={`${story.wrap} ${css.involve}`}>
        <h2>Support student programs.</h2>
        <StoryLink href={destinations.support}>
          View grants and support
        </StoryLink>
        <StoryLink href="/sponsors">Sponsor a program</StoryLink>
        <StoryLink href={destinations.partners}>Explore partnerships</StoryLink>
      </aside>
    </div>
  );
}
