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
    icon: "guide",
    advice:
      "Compare dates, eligibility and application instructions. A verified listing doesn’t imply an FP partnership.",
  },
  chapters: {
    art: "school",
    icon: "letter",
    advice:
      "Ask if there’s a group at your school or send FP a proposal for a new chapter.",
  },
  event: {
    art: "stage",
    icon: "mic",
    advice: "Check Events for new seminar dates.",
  },
  interns: {
    art: "bag",
    icon: "kit",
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
      <header className={s.day}>
        <div className={s.frame}>
          <p className={s.eyebrow}>Programs</p>
          <EmphasizedHeading
            as="h1"
            before="How would you"
            emphasis="like to learn?"
          />
          <p>
            Explore healthcare with a local provider, your classmates or a
            visiting speaker.
          </p>
          <ProgramIndex
            choices={entries.map(({ id, name, icon }) => ({
              id,
              icon,
              label: id === "interns" ? "Internships" : name,
            }))}
          />
        </div>
      </header>
      {entries.map((program, i) => (
        <section
          key={program.id}
          id={program.id}
          tabIndex={-1}
          aria-labelledby={"program-" + program.id}
          className={s.row}
        >
          <div className={s.frame}>
            <div className={s.scene}>
              <Miniature art={program.art} eager={i === 0} />
            </div>
            <div className={s.description}>
              <p className={s.eyebrow}>{program.kind}</p>
              <h2 id={"program-" + program.id}>{program.title}</h2>
            </div>
            <div className={s.copy}>
              <p>{program.description}</p>
              <p className={s.detail}>{program.advice}</p>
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
            </div>
          </div>
        </section>
      ))}
      <aside className={s.outreach}>
        <div className={s.frame}>
          <div>
            <h2>Have a program to share?</h2>
            <p>
              Talk with our team about hosting students or supporting a program.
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
        </div>
      </aside>
    </div>
  );
}
