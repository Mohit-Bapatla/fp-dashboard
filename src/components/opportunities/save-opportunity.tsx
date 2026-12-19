"use client";

import { Bookmark, BookmarkCheck, LoaderCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { updateDiscoverSave } from "@/app/dashboard/student/saved/actions";
import styles from "./opportunity-card.module.css";

export function SaveOpportunity({
  id,
  saved,
  title,
  removeLabel,
}: {
  id: string;
  saved: boolean;
  title: string;
  removeLabel?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);
  const Icon = pending ? LoaderCircle : saved ? BookmarkCheck : Bookmark;
  const label = saved ? (removeLabel ?? "Unsave") : "Save";

  function toggle() {
    if (pending) return;
    setError(false);
    startTransition(async () => {
      try {
        const updated = await updateDiscoverSave(id, !saved);
        setError(!updated);
      } catch {
        setError(true);
      }
    });
  }

  return (
    <div className={styles.save}>
      <button
        type="button"
        onClick={toggle}
        aria-label={`${label} ${title}`}
        aria-pressed={saved}
        disabled={pending}
        aria-busy={pending}
      >
        <Icon
          aria-hidden="true"
          size={18}
          className={pending ? "motion-safe:animate-spin" : undefined}
        />
        {label}
      </button>
      {error ? <p role="alert">Couldn’t update. Please try again.</p> : null}
    </div>
  );
}
