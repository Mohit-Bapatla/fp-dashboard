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
    <article className="workspace-panel flex flex-col items-start">
      <Icon aria-hidden="true" className="h-5 w-5 text-primary" />
      <h2 className="workspace-title mt-4">{title}</h2>
      <p className="mt-2 grow text-sm leading-6 text-muted-foreground">
        {description}
      </p>
      {href.startsWith("mailto:") ? (
        <a
          aria-label={`${actionLabel} at ${SUPPORT_EMAIL}`}
          className="workspace-secondary mt-5"
          href={href}
        >
          {actionLabel}
        </a>
      ) : (
        <Link className="workspace-secondary mt-5" href={href}>
          {actionLabel}
        </Link>
      )}
    </article>
  );
}
