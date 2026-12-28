import { ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/lib/site-config";
import { MarketingContainer } from "@/components/marketing/page-shell";
import { CampusLink } from "./campus-link";
import { Miniature, ObjectArt, type MiniatureName } from "./artwork";
import { partnerQuestions, studentQuestions } from "./questions";
export { Readout, usePreview } from "./preview";
export {
  Miniature,
  ExperienceArt,
  GardenArt,
  ObjectArt,
  SceneArt,
} from "./artwork";
export { questionGroups, questions } from "./questions";
export {
  destinations,
  impactDate,
  impactSources,
  milestones,
  programs,
  audienceMetrics,
} from "./content";

type Invitation = {
  actions?: ReactNode;
  description: ReactNode;
  eyebrow: string;
  title: ReactNode;
};
export function Intro({
  actions,
  description,
  eyebrow,
  title,
  art,
  note,
}: Invitation & { art?: MiniatureName; note?: ReactNode }) {
  return (
    <section
      className={cn("fp-intro", art ? "fp-illustrated" : "fp-document")}
      data-art={art}
    >
      <MarketingContainer>
        <div className="fp-intro-content">
          <div className="fp-intro-title">
            <p className="fp-kicker">{eyebrow}</p>
            <h1>{title}</h1>
          </div>
          {art && (
            <div className="fp-plinth" aria-hidden>
              <Miniature art={art} eager />
            </div>
          )}
          <div className="fp-invitation">
            <div className="fp-summary">{description}</div>
            {actions && <div className="fp-next">{actions}</div>}
            {note && <div className="fp-action-note">{note}</div>}
          </div>
        </div>
      </MarketingContainer>
    </section>
  );
}

export function Section({
  children,
  className,
  id,
  tone = "paper",
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  tone?: "paper" | "sage";
}) {
  return (
    <section
      className={cn(
        "fp-section py-10 sm:py-14 lg:py-20",
        tone === "sage" ? "border-y border-border bg-muted/45" : "bg-page",
        className,
      )}
      id={id}
    >
      <MarketingContainer>{children}</MarketingContainer>
    </section>
  );
}

export function Closing({ actions, description, eyebrow, title }: Invitation) {
  return (
    <Section tone="sage">
      <div className="fp-closing">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--brand-leaf)]">
            {eyebrow}
          </p>
          <h2 className="mt-3 text-balance">{title}</h2>
          <div className="mt-4 text-pretty text-base leading-7 text-[#edf1de]">
            {description}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">{actions}</div>
      </div>
    </Section>
  );
}

export function Still({ children }: { children: ReactNode }) {
  return (
    <noscript>
      <div className="exp-still">{children}</div>
    </noscript>
  );
}

export function GuideLink({
  href,
  children,
  primary = false,
  external = false,
}: {
  href: string;
  children: ReactNode;
  primary?: boolean;
  external?: boolean;
}) {
  const Arrow = external ? ArrowUpRight : ArrowRight;
  return (
    <CampusLink
      className={primary ? "gd-go" : "gd-link"}
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {children}
      <Arrow aria-hidden size={17} />
    </CampusLink>
  );
}

export function FieldNotes({ partner = false }: { partner?: boolean }) {
  const features = partner ? partnerQuestions : studentQuestions;
  const id = partner ? "partner-faq" : "student-faq";
  return (
    <section
      className="gd gd-notes gd-space"
      id={id}
      aria-labelledby={id + "-title"}
    >
      <div className="gd-wrap">
        <div className="gd-cover">
          <div>
            <p className="gd-label">
              <BookOpen size={18} aria-hidden />
              {partner ? "Partner" : "Student"} FAQ
            </p>
            <h2 id={id + "-title"}>
              Questions from <em>{partner ? "partners" : "students"}</em>
            </h2>
          </div>
        </div>
        <div className="gd-cards">
          {features.map(({ id, label, art, question, summary }) => (
            <article key={id} className="gd-card">
              <div className="gd-index-tab">
                <span>{label}</span>
                <ObjectArt name={art} />
              </div>
              <h3>{question}</h3>
              <p>{summary}</p>
              {id === "partner-inquiry" && (
                <GuideLink href={siteConfig.contact.partnerships.href}>
                  Contact the outreach team
                </GuideLink>
              )}
            </article>
          ))}
        </div>
        <GuideLink href="/faq">
          {partner
            ? "Read the full FAQ"
            : "Read all frequently asked questions"}
        </GuideLink>
      </div>
    </section>
  );
}
