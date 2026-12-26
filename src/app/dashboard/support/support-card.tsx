import styles from "@/components/dashboard/guide.module.css";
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
    <article className={styles.contact}>
      <Icon aria-hidden="true" className="h-5 w-5 text-primary" />
      <div>
        <h2>{title}</h2>
        <p className="mt-2 grow text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      </div>
      {href.startsWith("mailto:") ? (
        <a
          aria-label={`${actionLabel} at ${SUPPORT_EMAIL}`}
          className="workspace-secondary"
          href={href}
        >
          {actionLabel}
        </a>
      ) : (
        <Link className="workspace-secondary" href={href}>
          {actionLabel}
        </Link>
      )}
    </article>
  );
}
