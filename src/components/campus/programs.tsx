import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { ArrowRight, ArrowUp } from "lucide-react";
import { Miniature } from "./artwork";
import { destinations, programs } from "./content";
import { CampusLink } from "./campus-link";
import { ProgramIndex } from "./program-index";
import s from "./programs.module.css";

const programRows = {
  directory: {
    art: "scope",
    advice:
      "Compare the host, dates, education level and application method. A verified listing alone does not establish an FP partnership.",
  },
  chapters: {
    art: "school",
    advice:
      "Ask FP about a group at your school or submit a request to start a new chapter. FP reviews each new chapter.",
  },
  event: {
    art: "stage",
    advice: "Watch the recap or visit Events to check for new dates.",
  },
  interns: {
    art: "bag",
    advice:
      "Ask FP about future programs or browse internships with other hosts.",
  },
} as const;
const choices = [
  "Find a healthcare role",
  "Meet other students",
  "Listen to a seminar",
  "Learn about past internships",
];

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
        <div className={s.frame + " " + s.desk}>
          <header>
            <p className={s.eyebrow}>Programs</p>
            <EmphasizedHeading
              as="h1"
              before="How would you"
              emphasis="like to learn?"
            />
            <p>
              Explore a role with a healthcare provider, meet students at your
              school or hear directly from professionals.
            </p>
            <ProgramIndex
              choices={programs.map((p, i) => ({
                id: p.id,
                label: choices[i],
                short: i === 3 ? "Internships" : p.name,
              }))}
            />
          </header>
          <div className={s.spreads}>
            {programs.map((program, i) => {
              const entry = programRows[program.id as keyof typeof programRows];
              const next = programs[(i + 1) % programs.length];
              return (
                <section
                  key={program.id}
                  id={program.id}
                  tabIndex={-1}
                  aria-labelledby={"program-" + program.id}
                >
                  <div className={s.scene}>
                    <Miniature art={entry.art} eager={i === 0} />
                  </div>
                  <div className={s.description}>
                    <p className={s.eyebrow}>{program.kind}</p>
                    <h2 id={"program-" + program.id}>{program.title}</h2>
                    <p>{program.description}</p>
                    <p className={s.detail}>{entry.advice}</p>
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
                        <CampusLink
                          className={s.link}
                          href={destinations.internship}
                        >
                          Other internships
                        </CampusLink>
                      )}
                    </div>
                  </div>
                  <div className={s.paging}>
                    <a href="#program-options">
                      <ArrowUp aria-hidden size={16} />
                      All choices
                    </a>
                    <a
                      href={"#" + next.id}
                      aria-label={"Next program, " + next.title}
                    >
                      Next program <ArrowRight aria-hidden size={16} />
                    </a>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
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
        </div>
      </section>
    </div>
  );
}
