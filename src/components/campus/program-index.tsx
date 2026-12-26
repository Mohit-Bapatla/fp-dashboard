"use client";

import { useSyncExternalStore } from "react";
import { ArrowRight } from "lucide-react";
import s from "./programs.module.css";

function subscribe(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}
const read = () => window.location.hash.slice(1);
const initial = () => null;

// Keep native fragment navigation, browser history, and the no-script
// edition intact. Only the current-link announcement needs enhancement.
export function ProgramIndex({
  choices,
}: {
  choices: { id: string; label: string; short: string }[];
}) {
  const hash = useSyncExternalStore(subscribe, read, initial);
  const current =
    hash === null
      ? undefined
      : (choices.find((item) => item.id === hash) ?? choices[0]);
  return (
    <nav
      aria-label="Jump to a program"
      id="program-options"
      className={s.choices}
    >
      {choices.map((choice, i) => (
        <a
          key={choice.id}
          href={"#" + choice.id}
          aria-current={current?.id === choice.id ? "location" : undefined}
        >
          <span className={s.number} aria-hidden>
            0{i + 1}
          </span>
          <span className={s.wide}>{choice.label}</span>
          <span className={s.small}>{choice.short}</span>
          <ArrowRight size={19} aria-hidden />
        </a>
      ))}
    </nav>
  );
}
