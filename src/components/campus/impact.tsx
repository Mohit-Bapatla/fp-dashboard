import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { ArrowDown } from "lucide-react";
import { seminar } from "@/lib/site-config";
import { ExperienceArt, Miniature } from "./artwork";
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
    ...impactSources[0],
    art: "bag",
    note: "Students found healthcare opportunities, joined school chapters and took part in FP programs.",
    link: { href: destinations.students, action: "Explore student pathways" },
  },
  {
    value: "200",
    label: "Verified opportunities listed",
    art: "scope",
    note: `FP reviewed these listings by ${impactDate}. Check the provider’s page for current deadlines and requirements.`,
    link: milestones[0],
  },
  {
    value: impactSources[1].value,
    label: milestones[1].title,
    art: "bridge",
    note: "Workforce partners facilitated documented or approved wage funding. FP supervised about 300 youth interns. FP did not raise these funds or pay interns directly.",
    link: milestones[1],
  },
  {
    value: "20K",
    label: "Estimated combined audience",
    art: "letter",
    note: "This estimate adds TikTok, LinkedIn and Instagram followers to newsletter subscribers. One person can appear on multiple channels.",
    link: milestones[3],
  },
] as const;

// Match the road to each model rather than to a fixed page height. Each
// segment meets its neighbour at the midpoint, including when text wraps.
function Road() {
  return (
    <svg
      className={css.road}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden
    >
      {[
        ["M0 50 C16 50 21 30 50 30 S84 50 100 50", css.across],
        ["M50 0 C50 20 32 23 32 50 S50 80 50 100", css.down],
      ].map(([path, direction]) => (
        <g key={direction} className={direction}>
          <path d={path} />
          <path d={path} />
          <path d={path} />
        </g>
      ))}
    </svg>
  );
}

function ImpactReport() {
  return (
    <section
      className={css.report}
      id="organization-impact"
      aria-labelledby="gd-impact-report"
    >
      <div className={story.wrap}>
        <header className={css.mast}>
          <p>FP team report · {impactDate}</p>
          <EmphasizedHeading
            as="h1"
            id="gd-impact-report"
            before="Our"
            emphasis="impact."
          />
        </header>
        <ol className={css.trail} role="list">
          {measures.map(({ value, label, art, note, link }, i) => (
            <li key={art}>
              <div className={css.stop}>
                <Road />
                {art === "letter" ? (
                  <ExperienceArt name={art} />
                ) : (
                  <Miniature art={art} eager={i === 0} />
                )}
              </div>
              <div className={css.figure}>
                <h2>
                  <strong>{value}</strong>
                  <span>{label}</span>
                </h2>
                <p>{note}</p>
                <StoryLink
                  href={link.href}
                  external={link.href.startsWith("https://")}
                >
                  {link.action}
                </StoryLink>
              </div>
            </li>
          ))}
        </ol>
        <div className={css.index}>
          <StoryLink href="/#impact">Explore the {impactDate} mural</StoryLink>
          <CampusLink href="#seminar-impact">
            Jump to the seminar report <ArrowDown size={17} aria-hidden />
          </CampusLink>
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
