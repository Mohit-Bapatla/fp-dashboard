import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { MarketingContainer, PageHero } from "./page-shell";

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
  const entries = sections.map((section) => ({
    ...section,
    id: section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  }));
  return (
    <>
      <PageHero description={description} eyebrow={eyebrow} title={title} />
      <MarketingContainer className="grid items-start gap-8 pt-7 pb-12 sm:pt-11 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,19.5rem)] lg:gap-x-20 lg:pb-20">
        <aside className="grid gap-5 lg:col-start-2 lg:row-start-1">
          <div
            className={
              review
                ? "rounded-2xl border-l-4 border-warning bg-[var(--brand-apricot)] p-5"
                : "rounded-2xl bg-muted p-5"
            }
          >
            {note}
          </div>
          <nav aria-label="On this page" className="hidden lg:block">
            <p className="fp-overline mb-3">On this page</p>
            {entries.map((entry) => (
              <a
                key={entry.id}
                className="group flex min-h-11 items-center justify-between gap-2 border-t border-border py-2 text-sm text-primary underline-offset-4 hover:underline"
                href={"#" + entry.id}
              >
                {entry.title}
                <ArrowRight
                  className="shrink-0 transition-transform group-hover:translate-x-1"
                  size={15}
                  aria-hidden
                />
              </a>
            ))}
          </nav>
        </aside>
        <article className="max-w-[72ch] divide-y divide-border text-base leading-[1.78] text-foreground lg:col-start-1 lg:row-start-1">
          {entries.map((entry) => (
            <section
              key={entry.id}
              id={entry.id}
              className="py-7 first:pt-0 last:pb-0"
            >
              <h2 className="mb-2 font-display text-[clamp(1.65rem,3vw,2.15rem)] leading-[1.13] tracking-[-.036em]">
                {entry.title}
              </h2>
              {entry.content}
            </section>
          ))}
          <Link
            href="/contact#general-support"
            className="inline-flex min-h-11 items-center gap-2 font-bold text-primary underline underline-offset-4"
          >
            Get help <ArrowRight aria-hidden size={16} />
          </Link>
        </article>
      </MarketingContainer>
    </>
  );
}
