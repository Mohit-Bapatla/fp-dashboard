"use client";

import { useRef, useState, useTransition } from "react";
import { updateDiscoverSave } from "@/app/dashboard/student/saved/actions";
import { SaveHeart } from "./save-heart";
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
  const busy = useRef(false);
  const [feedback, setFeedback] = useState<{
    id: string;
    result: "saved" | "failed";
  } | null>(null);
  const state = feedback?.id === id ? feedback.result : null;
  const label = pending
    ? saved
      ? "Removing…"
      : "Saving…"
    : saved
      ? (removeLabel ?? "Saved")
      : "Save";

  function toggle() {
    if (pending || busy.current) return;
    busy.current = true;
    setFeedback(null);
    startTransition(async () => {
      let updated = false;
      try {
        updated = await updateDiscoverSave(id, !saved);
      } catch {
        // A connection error gives us no confirmation. Keep the last
        // server-backed state and let the student retry the same action.
      } finally {
        busy.current = false;
      }
      if (!updated) setFeedback({ id, result: "failed" });
      else if (
        !saved &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        setFeedback({ id, result: "saved" });
      }
    });
  }

  return (
    <div className={styles.save}>
      <button
        type="button"
        onClick={toggle}
        aria-label={`${label} ${title}`}
        aria-pressed={removeLabel ? undefined : saved}
        aria-disabled={pending}
        aria-busy={pending}
        title={saved ? "Remove from Saved" : "Save opportunity"}
        onAnimationEnd={() => {
          if (state === "saved") setFeedback(null);
        }}
      >
        <SaveHeart filled={saved} confirmed={state === "saved" && !pending} />
        {label}
      </button>
      {state === "failed" ? (
        <p role="alert">Couldn’t confirm the change. Try again.</p>
      ) : null}
    </div>
  );
}
