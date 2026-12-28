import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { siteConfig } from "@/lib/site-config";
import styles from "./directory.module.css";

export function DirectoryRecovery({
  title,
  children,
  actions,
}: {
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <section
      aria-labelledby="directory-recovery-title"
      className={`fp-studio ${styles.recovery}`}
    >
      <div className={styles.container}>
        <div>
          <h1 id="directory-recovery-title">{title}</h1>
          <p>{children}</p>
          <div>
            {actions}
            <Link href={siteConfig.contact.generalSupport.href}>
              Contact support <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </div>
        <Image
          alt=""
          src="/model/guide/cardfile-sm.webp"
          unoptimized
          loading="eager"
          width={440}
          height={290}
        />
      </div>
    </section>
  );
}
