import { ArrowRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./guide.module.css";

export function Guide({
  children,
  checklist,
}: {
  children: ReactNode;
  checklist: ReactNode;
}) {
  return (
    <div className={styles.guide}>
      <div className={styles.index}>{children}</div>
      <div className={styles.checklist}>{checklist}</div>
    </div>
  );
}

export function GuideLink({
  description,
  href,
  icon: Icon,
  title,
}: {
  description: string;
  href: string;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <Link className={styles.link} href={href} prefetch={false}>
      <Icon aria-hidden size={20} />
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <ArrowRight aria-hidden size={18} />
    </Link>
  );
}

export function GuideChecklist({
  children,
  title,
}: {
  children: Array<string | { text: string; href: string }>;
  title: string;
}) {
  return (
    <section>
      <h2>{title}</h2>
      <ol>
        {children.map((item) =>
          typeof item === "string" ? (
            <li key={item}>{item}</li>
          ) : (
            <li key={item.href}>
              <Link
                href={item.href}
                prefetch={false}
                className={styles.stepLink}
              >
                {item.text}
                <ArrowRight size={16} aria-hidden />
              </Link>
            </li>
          ),
        )}
      </ol>
    </section>
  );
}
