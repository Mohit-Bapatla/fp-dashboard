"use client";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { CampusLink } from "./campus-link";
import styles from "./contact.module.css";

export function MailAddress({ email, href }: { email: string; href: string }) {
  const [status, setStatus] = useState<"ready" | "copied" | "failed">("ready");

  useEffect(() => {
    if (status !== "copied") return;
    const timeout = window.setTimeout(() => setStatus("ready"), 3000);
    return () => window.clearTimeout(timeout);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className={styles.address}>
      <CampusLink
        className={styles.email}
        href={href}
        aria-describedby="mail-guidance"
      >
        {email}
      </CampusLink>
      <button
        type="button"
        aria-label={`Copy ${email}`}
        title="Copy email address"
        onClick={copy}
        onBlur={() => setStatus("ready")}
      >
        {status === "copied" ? (
          <Check aria-hidden size={18} />
        ) : (
          <Copy aria-hidden size={18} />
        )}
      </button>
      <span role="status">
        {status === "copied" && "Email address copied."}
        {status === "failed" &&
          "Couldn’t copy. Select the email address and copy it manually."}
      </span>
    </div>
  );
}
