import Link from "next/link";
import { ArrowRight, ArrowUp } from "lucide-react";
import type { ReactNode } from "react";
import { Contents } from "@/components/field-guide/contents";
import s from "./policy-page.module.css";

type PolicySection = { title: string; content: ReactNode };

type PolicyPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  sections: PolicySection[];
  note: ReactNode;
  review?: boolean;
};

export function PolicyPage({
  eyebrow,
  title,
  description,
  sections,
  note,
  review,
}: PolicyPageProps) {
  // Published anchors are stable, including any final punctuation.
  const items = sections.map(({ title }) => ({
    title,
    id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  }));
  return (
    <div className={"fp-studio " + s.policy}>
      <header id="document" className={s.front} tabIndex={-1}>
        <div className={s.cover}>
          <div className={s.title}>
            <p>{eyebrow}</p>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          <aside
            aria-label="Publication note"
            className={review ? s.draft : s.note}
          >
            {note}
          </aside>
        </div>
      </header>
      <div className={s.reader}>
        <Contents label="On this page" items={items} />
        <article aria-label={title} className={s.copy}>
          {sections.map(({ title, content }, i) => (
            <section key={items[i].id} id={items[i].id} tabIndex={-1}>
              <h2>{title}</h2>
              {content}
            </section>
          ))}
          <div className={s.end}>
            <Link href="/contact#general-support">
              Get help <ArrowRight aria-hidden size={17} />
            </Link>
            <a href="#document">
              Back to top <ArrowUp size={17} aria-hidden />
            </a>
          </div>
        </article>
      </div>
    </div>
  );
}
