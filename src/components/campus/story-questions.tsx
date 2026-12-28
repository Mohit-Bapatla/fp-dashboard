import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { Plus } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { StoryLink } from "./story-link";
import { studentQuestions, partnerQuestions } from "./questions";
import story from "./public-story.module.css";
import css from "./story-questions.module.css";

export function StoryQuestions({ partner = false }: { partner?: boolean }) {
  const id = partner ? "partner-faq" : "student-faq";
  const questions = partner ? partnerQuestions : studentQuestions;
  return (
    <section id={id} aria-labelledby={id + "-title"} className={css.questions}>
      <div className={`${story.wrap} ${css.inner}`}>
        <EmphasizedHeading
          as="h2"
          id={id + "-title"}
          before="Questions from"
          emphasis={partner ? "partners" : "students"}
        />
        <div className={css.items}>
          {questions.map(({ question, summary, id }) => (
            <details key={id}>
              <summary>
                <span>{question}</span>
                <Plus size={22} aria-hidden />
              </summary>
              <p>{summary}</p>
              {id === "partner-inquiry" && (
                <StoryLink href={siteConfig.contact.partnerships.href}>
                  Contact the outreach team
                </StoryLink>
              )}
            </details>
          ))}
          <StoryLink href="/faq">Read the full FAQ</StoryLink>
        </div>
      </div>
    </section>
  );
}
