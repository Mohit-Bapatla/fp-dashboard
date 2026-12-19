"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

type Scene = "campus" | "programs" | "impact";
type Entry = { id: string; title: string };
type Point = { x: number; y: number };
const subscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;

function readSelection(key: string, length: number) {
  if (typeof window === "undefined") return 0;
  try {
    const index = Number(window.sessionStorage.getItem(key));
    return Number.isInteger(index) && index >= 0 && index < length ? index : 0;
  } catch {
    return 0;
  }
}

function storeSelection(key: string, value: number) {
  try {
    window.sessionStorage.setItem(key, String(value));
  } catch {
    // The map remains usable in browsers that disable storage.
  }
}

// Preserve the active program while the pointer crosses another label on
// the way to its CTA. Project the direction of travel onto the link bounds.
function movingToLink(from: Point, to: Point, link?: DOMRect) {
  if (!link) return false;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const left = link.left + link.width / 2 - to.x;
  const top = link.top + link.height / 2 - to.y;
  return (
    dx * left + dy * top > 0 &&
    Math.abs(dx) < 90 &&
    Math.abs(dy) < 90 &&
    Math.abs(dx * top - dy * left) <=
      Math.abs(dx) * (link.height / 2 + 5) + Math.abs(dy) * (link.width / 2 + 5)
  );
}

export function useScene(name: Scene, entries: readonly Entry[]) {
  // Render all descriptions on the server. After hydration the user's last
  // selection (or a shared fragment) determines which one is visible.
  const hydrated = useSyncExternalStore(subscribe, onClient, onServer);
  const key = "fp.model." + name;
  const count = entries.length;
  const [selection, setSelection] = useState(() => readSelection(key, count));
  const [isExpanded, expand] = useState(
    () => name === "campus" && !!readSelection(key + ".list", 2),
  );
  const [arrived, setArrived] = useState(false);
  const [dismissed, dismiss] = useState<number | null>(null);
  const section = useRef<HTMLElement>(null);
  const pointer = useRef({ x: -1, y: -1, moved: false });
  const lastPoint = useRef<(Point & { along: boolean }) | null>(null);
  const current = useRef(selection);
  const index = hydrated ? selection : 0;
  const expanded = hydrated && isExpanded;
  const showAll = expanded && name === "impact";

  useEffect(() => {
    const element = section.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setArrived(true);
        observer.disconnect();
      },
      { threshold: 0.08 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function updatePointer(event: globalThis.PointerEvent) {
      if (event.pointerType === "touch") return;
      const { clientX: x, clientY: y } = event;
      pointer.current = {
        x,
        y,
        moved: x !== pointer.current.x || y !== pointer.current.y,
      };
    }
    function followHash() {
      const prefix = name === "programs" ? "program" : name;
      const position = entries.findIndex(
        (entry) => window.location.hash === `#${prefix}-${entry.id}`,
      );
      if (position < 0) return;
      current.current = position;
      setSelection(position);
      storeSelection(key, position);
    }
    followHash();
    document.addEventListener("pointermove", updatePointer, true);
    window.addEventListener("hashchange", followHash);
    return () => {
      document.removeEventListener("pointermove", updatePointer, true);
      window.removeEventListener("hashchange", followHash);
    };
  }, [name, entries, key]);

  function select(position: number) {
    dismiss(null);
    if (position === current.current) return;
    current.current = position;
    setSelection(position);
    storeSelection(key, position);
  }

  function preview(position: number, event: PointerEvent<HTMLElement>) {
    if (
      event.pointerType === "touch" ||
      !window.matchMedia("(any-hover: hover)").matches ||
      event.buttons ||
      !pointer.current.moved
    )
      return;
    if (name === "programs") {
      const last = lastPoint.current;
      const point = { x: event.clientX, y: event.clientY };
      const along =
        !!last &&
        (last.along || position === current.current) &&
        movingToLink(
          last,
          point,
          section.current
            ?.querySelector(".program-story:not([hidden]) a")
            ?.getBoundingClientRect(),
        );
      lastPoint.current = { ...point, along };
      if (along) return;
    }
    if (position !== current.current) select(position);
  }

  function navigate(event: KeyboardEvent<HTMLElement>, position: number) {
    const parent = event.currentTarget.parentElement;
    if (!parent || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === "Escape") {
      dismiss(position);
      return;
    }
    if (event.key === " " && event.currentTarget.tagName === "A") {
      event.preventDefault();
      select(position);
      return;
    }
    const stride = parent.dataset.group === "grid" ? 2 : 1;
    const targets: Record<string, number> = {
      ArrowLeft: position - 1,
      ArrowRight: position + 1,
      ArrowDown: position + stride,
      ArrowUp: position - stride,
      Home: 0,
      End: count - 1,
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    const next = (targets[event.key] + count) % count;
    parent
      .querySelector<HTMLElement>(`[data-target="${next}"]`)
      ?.focus({ preventScroll: true });
  }

  function target(position: number, button = false) {
    return {
      "data-target": position,
      "data-current-choice": index === position ? "" : undefined,
      "data-dismiss": dismissed === position ? "" : undefined,
      "aria-current": button ? undefined : index === position,
      "aria-pressed": button ? index === position : undefined,
      onPointerMove: (event: PointerEvent<HTMLElement>) =>
        preview(position, event),
      onPointerLeave: (event: PointerEvent<HTMLElement>) => {
        if (name !== "programs") return;
        const next = event.relatedTarget;
        if (
          !(next instanceof Element) ||
          !section.current?.contains(next.closest("[data-target]"))
        )
          lastPoint.current = null;
      },
      onFocus: () => select(position),
      onClick: () => select(position),
      onKeyDown: (event: KeyboardEvent<HTMLElement>) =>
        navigate(event, position),
    };
  }

  function setExpanded(value: boolean) {
    expand(value);
    if (name === "campus") storeSelection(key + ".list", Number(value));
  }

  return {
    index,
    expanded,
    setExpanded,
    target,
    step: (delta: number) => select((index + count + delta) % count),
    status:
      hydrated && !showAll
        ? `${entries[index].title}, ${index + 1} of ${count}`
        : "",
    entry: (position: number) => ({
      "data-entry": position,
      hidden: hydrated && !showAll && index !== position,
    }),
    root: {
      ref: section,
      className: name + " exhibit" + (arrived ? " arrived" : ""),
      "data-all": showAll ? "" : undefined,
      "data-index": index,
      "data-ready": hydrated ? "" : undefined,
    },
  };
}
