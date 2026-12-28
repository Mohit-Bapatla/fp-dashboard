"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

type Sample = { x: number; y: number };

// Only hesitate when the pointer is actually travelling through a sibling
// toward the current action. Works for both a row of keys and a map of pins.
function crossingToAction(previous: Sample, next: Sample, panelId: string) {
  const panel = document.getElementById(panelId);
  const area = panel?.closest("[data-preview-panel]") ?? panel;
  const action = area?.querySelector<HTMLElement>(
    '[data-shown="true"] a[href], [data-preview-action]',
  );
  if (!action) return false;

  // Intersect the forward ray with the link, allowing for small hand movements.
  const box = action.getBoundingClientRect();
  const dx = next.x - previous.x;
  const dy = next.y - previous.y;
  const withinX = (x: number) => x >= box.left - 12 && x <= box.right + 12;
  const withinY = (y: number) => y >= box.top - 12 && y <= box.bottom + 12;
  const edgeX = dx > 0 ? box.left : box.right;
  const edgeY = dy > 0 ? box.top : box.bottom;
  return (
    (dx !== 0 &&
      (edgeX - next.x) / dx >= 0 &&
      withinY(next.y + ((edgeX - next.x) * dy) / dx)) ||
    (dy !== 0 &&
      (edgeY - next.y) / dy >= 0 &&
      withinX(next.x + ((edgeY - next.y) * dx) / dy))
  );
}

// On a short screen the explanation can be entirely below the tapped choice.
// Move only as far as needed after activation, never on hover or ordinary focus.
function revealExplanation(panelId: string) {
  requestAnimationFrame(() => {
    const panel = document.getElementById(panelId);
    if (!panel || !matchMedia("(max-width: 880px)").matches) return;
    const visible =
      panel.querySelector<HTMLElement>('[data-shown="true"]') ?? panel;
    const content = visible.querySelector<HTMLElement>("h2, h3") ?? visible;
    const viewport = window.visualViewport?.height ?? window.innerHeight;
    const rect = visible.getBoundingClientRect();
    const title = content.getBoundingClientRect();
    if (rect.bottom < viewport - 12 && title.top >= 68) return;
    const target = rect.height < viewport - 110 ? visible : content;
    target.scrollIntoView({
      block: "nearest",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  });
}

function moveFocus(event: KeyboardEvent<HTMLButtonElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const options = event.currentTarget
    .closest("[role=group],ol")
    ?.querySelectorAll<HTMLButtonElement>("button[data-preview]");
  if (!options?.length) return;
  const index = Array.from(options).indexOf(event.currentTarget);
  const targets: Record<string, number> = {
    Home: 0,
    End: options.length - 1,
    ArrowRight: index + 1,
    ArrowDown: index + 1,
    ArrowLeft: index - 1,
    ArrowUp: index - 1,
  };
  if (!Object.hasOwn(targets, event.key)) return;
  event.preventDefault();
  options[(targets[event.key] + options.length) % options.length].focus();
}

export function usePreview(initial = 0) {
  const [index, select] = useState(initial);
  const pointer = useRef<Sample | null>(null);
  const pending = useRef<number | undefined>(undefined);
  const cancel = useCallback(() => {
    window.clearTimeout(pending.current);
    pending.current = undefined;
  }, []);
  useEffect(() => cancel, [cancel]);

  function show(position: number, sample: Sample | null = null) {
    cancel();
    pointer.current = sample;
    select(position);
  }
  function choice(position: number, panelId: string) {
    return {
      "data-preview": position,
      "aria-controls": panelId,
      "aria-pressed": position === index,
      tabIndex: position === index ? 0 : -1,
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        if (
          event.pointerType === "touch" ||
          event.buttons ||
          !window.matchMedia("(any-hover: hover)").matches
        )
          return;
        const { clientX: x, clientY: y } = event;
        const previous = pointer.current;
        const next = { x, y };
        if (previous?.x === x && previous.y === y) return;
        if (position === index) {
          pointer.current = next;
          return;
        }
        if (previous && crossingToAction(previous, next, panelId)) {
          // Allow for a missed frame or a slow trackpad on the way to the
          // action. A deliberate pause selects the crossed option. Ordinary
          // hovers skip this timer entirely.
          cancel();
          pending.current = window.setTimeout(() => show(position, next), 100);
          return;
        }
        show(position, next);
      },
      onPointerDown: cancel,
      onPointerCancel: cancel,
      onPointerLeave(event: PointerEvent<HTMLButtonElement>) {
        cancel();
        // WebKit can dispatch leave and move when scrolling brings a new
        // option under a stationary mouse. Keep the sample for that move.
        if (
          pointer.current?.x === event.clientX &&
          pointer.current.y === event.clientY
        )
          return;
        const group = event.currentTarget.closest("[role=group],ol");
        if (
          !(event.relatedTarget instanceof Element) ||
          !group?.contains(event.relatedTarget)
        )
          pointer.current = null;
      },
      onFocus: () => show(position),
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        // Focus follows pointer-down in some browsers and clears the hover
        // sample. A click at an edge can land the very next move on a sibling.
        const touch =
          "pointerType" in event.nativeEvent &&
          event.nativeEvent.pointerType === "touch";
        show(
          position,
          event.detail && !touch
            ? { x: event.clientX, y: event.clientY }
            : null,
        );
        // Keyboard and assistive activations have no click count. The live
        // region announces the change without scrolling focus out of view.
        if (event.detail > 0) revealExplanation(panelId);
      },
      onKeyDown: moveFocus,
    };
  }
  return { index, show, choice };
}

// Stacking the alternatives reserves space for the longest copy.
// Only the selected alternative belongs in the accessibility tree and tab order.
export function Readout({
  index,
  children,
  id,
  className = "",
}: {
  index: number;
  children: ReactNode[];
  id?: string;
  className?: string;
}) {
  return (
    <div
      id={id}
      className={`exp-readout ${className}`}
      aria-live="polite"
      aria-atomic="true"
    >
      {children.map((content, position) => (
        <div
          key={position}
          aria-hidden={position !== index}
          inert={position !== index}
          data-shown={position === index}
        >
          {content}
        </div>
      ))}
    </div>
  );
}
