import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function MarketingContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[1240px] pr-[max(1.25rem,env(safe-area-inset-right))] pl-[max(1.25rem,env(safe-area-inset-left))] sm:pr-[max(2rem,env(safe-area-inset-right))] sm:pl-[max(2rem,env(safe-area-inset-left))]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionHeading({
  align = "left",
  description,
  eyebrow,
  title,
}: {
  align?: "left" | "center";
  description?: ReactNode;
  eyebrow?: string;
  title: ReactNode;
}) {
  return (
    <div
      className={cn(
        "fp-section-title min-w-0 max-w-2xl",
        align === "center" && "mx-auto text-center",
      )}
    >
      {eyebrow ? <p className="fp-overline">{eyebrow}</p> : null}
      <h2
        className={cn(
          "font-display text-balance text-3xl font-[550] tracking-[-0.035em] text-brand-navy sm:text-4xl",
          eyebrow && "mt-3",
        )}
      >
        {title}
      </h2>
      {description ? (
        <div className="mt-4 text-pretty text-base leading-7 text-muted-foreground sm:text-lg">
          {description}
        </div>
      ) : null}
    </div>
  );
}

export function PageHero({
  actions,
  description,
  eyebrow,
  title,
}: {
  actions?: ReactNode;
  description: ReactNode;
  eyebrow: string;
  title: ReactNode;
}) {
  return (
    <section className="border-b border-border bg-[var(--brand-apricot)] py-9 sm:py-14">
      <MarketingContainer>
        <div className="max-w-3xl">
          <p className="fp-overline">{eyebrow}</p>
          <h1 className="mt-3 font-display text-[clamp(2.35rem,5.6vw,4.75rem)] leading-[1.03] tracking-[-.045em]">
            {title}
          </h1>
          <div className="mt-4 max-w-2xl text-pretty leading-7 text-foreground sm:text-lg">
            {description}
          </div>
          {actions && (
            <div className="mt-6 flex flex-wrap gap-3">{actions}</div>
          )}
        </div>
      </MarketingContainer>
    </section>
  );
}
export const primaryButtonClass = "fp-button";
export const secondaryButtonClass = "fp-button fp-button-secondary";
export const textLinkClass =
  "inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
