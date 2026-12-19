import Link from "next/link";
import type { LifeBuoy } from "lucide-react";
import { SUPPORT_EMAIL } from "@/lib/support-contact";

export function SupportCard({
  actionLabel = "Open",
  description,
  href,
  icon: Icon,
  title,
}: {
  actionLabel?: string;
  description: string;
  href: string;
  icon: typeof LifeBuoy;
  title: string;
}) {
  return (
    <article className="rounded-lg border border-border bg-background p-5 shadow-sm">
      <Icon aria-hidden="true" className="h-5 w-5 text-primary" />
      <h2 className="mt-4 text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {description}
      </p>
      {href.startsWith("mailto:") ? (
        <a
          aria-label={`${actionLabel} at ${SUPPORT_EMAIL}`}
          className="mt-5 inline-flex min-h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          href={href}
        >
          {actionLabel}
        </a>
      ) : (
        <Link
          className="mt-5 inline-flex min-h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          href={href}
        >
          {actionLabel}
        </Link>
      )}
    </article>
  );
}
