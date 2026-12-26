"use client";

import { ArrowRight, Check, Columns2, X } from "lucide-react";
import Link from "next/link";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import styles from "./compare.module.css";

const rows = [
  ["availability", "Applications"],
  ["deadline", "Deadline"],
  ["money", "Pay or cost"],
  ["location", "Location and format"],
  ["education", "Education and age"],
  ["application", "Application route"],
  ["type", "Experience"],
] as const;

export type ComparisonItem = {
  id: string;
  title: string;
  host: string;
  href: string;
  linkEducation?: boolean;
} & Record<(typeof rows)[number][0], string>;

const ComparisonContext = createContext<{
  selected: ComparisonItem[];
  dock: ReactNode;
  dockId?: string;
  toggle: (item: ComparisonItem, trigger: HTMLButtonElement) => void;
} | null>(null);

// This choice belongs to the current browser view. There is no account
// mutation, URL history, persistent storage or export of profile matches.
export function ComparisonProvider({
  children,
  availableIds,
  visibleIds,
  related,
}: {
  children: ReactNode;
  availableIds?: string[];
  visibleIds?: string[];
  related?: boolean;
}) {
  const [items, setItems] = useState<ComparisonItem[]>([]);
  const [open, setOpen] = useState(false);
  const selected = availableIds
    ? items.filter(
        (item) => availableIds.length > 1 && availableIds.includes(item.id),
      )
    : items;
  const full = selected.length === 2;
  const origin = useRef<HTMLElement | null>(null);

  function toggle(item: ComparisonItem, trigger: HTMLButtonElement) {
    const added = selected.some(({ id }) => id === item.id);
    if (added) {
      setItems(selected.filter(({ id }) => id !== item.id));
    } else {
      origin.current = trigger;
      if (!full) setItems([...selected, item]);
      if (selected.length) {
        // WebKit does not focus buttons on a pointer press. Giving the
        // opener focus lets the browser restore it when the dialog closes.
        trigger.focus({ preventScroll: true });
        setOpen(true);
      }
    }
  }

  // Tether feedback to the latest selected row. A previous-page choice
  // stays in the results header until a visible item is selected.
  const dockId = selected
    .slice()
    .reverse()
    .find((item) => (visibleIds ?? availableIds)?.includes(item.id))?.id;
  const dock = selected.length > 0 && (
    <div className={styles.dock} role="group" aria-label="Comparison">
      {full ? (
        <button
          className={styles.launch}
          type="button"
          aria-haspopup="dialog"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            setOpen(true);
          }}
        >
          <Columns2 size={18} aria-hidden /> Compare 2 listings
        </button>
      ) : related ? (
        <a className={styles.launch} href="#related-heading">
          Compare with a related listing <ArrowRight size={15} aria-hidden />
        </a>
      ) : (
        <span aria-live="polite">Choose one more to compare</span>
      )}
      <button
        type="button"
        className={styles.clear}
        aria-label="Clear comparison"
        onClick={() => {
          setItems([]);
          if (origin.current?.isConnected) origin.current.focus();
        }}
      >
        <X size={19} aria-hidden />
      </button>
    </div>
  );
  return (
    <ComparisonContext value={{ selected, toggle, dockId, dock }}>
      {children}
      {open && full && (
        <ComparisonDialog
          items={selected}
          dismiss={() => setOpen(false)}
          remove={(id) => {
            setOpen(false);
            setItems(selected.filter((item) => item.id !== id));
            // Closing a native dialog restores focus to its opener. Removing
            // an item can also remove the dock button that opened it.
            requestAnimationFrame(() => {
              if (
                document.activeElement === document.body &&
                origin.current?.isConnected
              ) {
                origin.current.focus();
              }
            });
          }}
        />
      )}
    </ComparisonContext>
  );
}

export function ComparisonSlot({ id }: { id?: string }) {
  const context = useContext(ComparisonContext);
  return context && context.dockId === id ? context.dock : null;
}

export function CompareButton({ item }: { item: ComparisonItem }) {
  const comparison = useContext(ComparisonContext);
  if (!comparison) return null;
  const active = comparison.selected.some(({ id }) => id === item.id);
  const full = !active && comparison.selected.length === 2;
  return (
    <button
      type="button"
      className={styles.choice}
      onClick={(event) => comparison.toggle(item, event.currentTarget)}
      aria-label={
        full ? "View pair of selected opportunities" : `Compare ${item.title}`
      }
      aria-pressed={full ? undefined : active}
      aria-haspopup={
        !active && comparison.selected.length ? "dialog" : undefined
      }
    >
      {active ? (
        <Check size={16} aria-hidden />
      ) : (
        <Columns2 size={16} aria-hidden />
      )}
      {full ? "View pair" : "Compare"}
    </button>
  );
}

function ComparisonDialog({
  items,
  dismiss,
  remove,
}: {
  items: ComparisonItem[];
  dismiss: () => void;
  remove: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog
      className={styles.dialog}
      aria-labelledby="comparison-title"
      onCancel={dismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
      ref={dialog}
    >
      <div>
        <header>
          <h2 id="comparison-title">Compare opportunities</h2>
          <button type="button" onClick={dismiss} aria-label="Close comparison">
            <X size={22} aria-hidden />
          </button>
        </header>
        <div
          className={styles.sheet}
          tabIndex={0}
          role="region"
          aria-label="Listing comparison"
        >
          <div className={styles.titles}>
            {items.map((item) => (
              <div key={item.id}>
                <p>{item.host}</p>
                <h3>
                  <Link href={item.href} prefetch={false} onNavigate={dismiss}>
                    {item.title}
                  </Link>
                </h3>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  aria-label={`Remove ${item.title} from comparison`}
                >
                  <X size={14} aria-hidden /> Remove
                </button>
              </div>
            ))}
          </div>
          <dl>
            {rows.map(([name, label]) => (
              <div key={name}>
                <dt>{label}</dt>
                {items.map((item) => (
                  <dd key={item.id}>
                    <span className="sr-only">{item.title} — </span>
                    {name === "education" && item.linkEducation ? (
                      <Link
                        className="font-semibold underline underline-offset-4"
                        href={item.href + "#requirements"}
                        onNavigate={dismiss}
                        prefetch={false}
                      >
                        {item[name]}
                        <span className="sr-only"> for {item.title}</span>
                      </Link>
                    ) : (
                      item[name]
                    )}
                  </dd>
                ))}
              </div>
            ))}
          </dl>
          <p>
            Check the full listings and confirm dates, fees and eligibility with
            each host.
          </p>
        </div>
      </div>
    </dialog>
  );
}
