import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { ArrowRight, ArrowUp } from "lucide-react";
import { destinations, programs } from "./content";
import { CampusLink } from "./campus-link";
import { ProgramIndex } from "./program-index";
import s from "./programs.module.css";

const programRows = {
  directory: {
    label: "Find a healthcare role",
    art: "scope",
    advice:
      "Compare the host, dates, education level and application method. A verified listing alone does not establish an FP partnership.",
  },
  chapters: {
    label: "Meet other students",
    art: "school",
    advice:
      "Ask FP about a group at your school or submit a request to start a new chapter. FP reviews each new chapter.",
  },
  event: {
    label: "Listen to a seminar",
    art: "stage",
    advice: "Watch the recap or visit Events to check for new dates.",
  },
  interns: {
    label: "Learn about past internships",
    art: "bag",
    advice:
      "Ask FP about future programs or browse internships with other hosts.",
  },
} as const;
const entries = programs.map((program) => ({
  ...program,
  ...programRows[program.id as keyof typeof programRows],
}));

export function Programs() {
  return (
    <div className={"fp-studio " + s.programs}>
      <link
        rel="preload"
        as="image"
        href="/model/guide/meadow-sm.webp"
        fetchPriority="high"
      />
      <div className={s.day}>
        <header className={s.frame + " " + s.desk}>
          <div>
            <p className={s.eyebrow}>Programs</p>
            <EmphasizedHeading
              as="h1"
              before="How would you"
              emphasis="like to learn?"
            />
          </div>
          <p>
            Explore a role with a healthcare provider, meet students at your
            school or hear directly from professionals.
          </p>
        </header>
        <ProgramIndex
          choices={entries.map((p) => ({
            id: p.id,
            label: p.label,
            short: p.id === "interns" ? "Internships" : p.name,
            art: p.art,
          }))}
        />
      </div>
      <div className={s.spreads}>
        {entries.map((program, i) => (
          <section
            key={program.id}
            id={program.id}
            tabIndex={-1}
            aria-labelledby={"program-" + program.id}
          >
            <div className={s.description}>
              <p className={s.eyebrow}>
                <span aria-hidden>0{i + 1}</span>
                {program.kind}
              </p>
              <h2 id={"program-" + program.id}>{program.title}</h2>
              <p>{program.description}</p>
              <p className={s.detail}>{program.advice}</p>
            </div>
            <div className={s.actions}>
              <CampusLink className="fp-button" href={program.href}>
                {program.action} <ArrowRight aria-hidden size={18} />
              </CampusLink>
              {program.id === "event" && (
                <CampusLink className={s.link} href="/events">
                  All events
                </CampusLink>
              )}
              {program.id === "interns" && (
                <CampusLink className={s.link} href={destinations.internship}>
                  Other internships
                </CampusLink>
              )}
            </div>
          </section>
        ))}
      </div>
      <section className={s.frame + " " + s.outreach}>
        <div>
          <h2>Have a program to share?</h2>
          <p>
            Discuss a placement with the outreach team or explore how your
            organization could support student access.
          </p>
        </div>
        <div className={s.actions}>
          <CampusLink className="fp-button" href="/partners">
            Offer a program <ArrowRight size={17} aria-hidden />
          </CampusLink>
          <CampusLink className={s.link} href="/support">
            Support FP
          </CampusLink>
          <a className={s.link} href="#program-options">
            All programs <ArrowUp aria-hidden size={16} />
          </a>
        </div>
      </section>
    </div>
  );
}
