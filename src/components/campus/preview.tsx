"use client";

import {
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

type Sample = {
  item: HTMLElement;
  x: number;
  y: number;
  fromX: number;
  fromY: number;
};

// A diagonal trip to the preview link may cross a neighboring option.
// Don't replace that link partway through the trip.
function movingTowardPanel(
  previous: Sample,
  event: PointerEvent,
  panelId: string,
) {
  const { currentTarget, clientX: x, clientY: y } = event;
  const group = currentTarget
    .closest("ol,[role=group]")
    ?.getBoundingClientRect();
  const target = document.getElementById(panelId);
  const panel = (
    target?.closest("[data-preview-panel]") ?? target
  )?.getBoundingClientRect();
  if (!group || !panel) return false;

  const start = previous.item.getBoundingClientRect();
  const next = currentTarget.getBoundingClientRect();
  const dx = x - previous.fromX;
  const dy = y - previous.fromY;

  if (
    Math.abs(start.top - next.top) < 4 &&
    panel.top >= group.bottom - 2 &&
    y > next.top + next.height * 0.65 &&
    dy > 6 &&
    y >= previous.y &&
    Math.abs(x - previous.x) < next.width * 0.76
  ) {
    const projectedX = x + ((panel.top - y) * dx) / dy;
    return projectedX >= panel.left - 10 && projectedX <= panel.right + 10;
  }
  if (
    Math.abs(start.left - next.left) < 4 &&
    panel.left >= group.right - 2 &&
    x > next.left + next.width * 0.65 &&
    dx > 6 &&
    x >= previous.x &&
    Math.abs(y - previous.y) < next.height * 0.76
  ) {
    const projectedY = y + ((panel.left - x) * dy) / dx;
    return projectedY >= panel.top - 10 && projectedY <= panel.bottom + 10;
  }
  return false;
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
  function show(next: number) {
    pointer.current = null;
    select(next);
  }
  function choice(position: number, panelId: string, inlineOnMobile = false) {
    return {
      "data-preview": position,
      "aria-controls": panelId,
      "aria-pressed": position === index,
      tabIndex: position === index ? 0 : -1,
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        if (
          event.pointerType === "touch" ||
          (inlineOnMobile && window.matchMedia("(max-width: 849px)").matches) ||
          event.buttons ||
          !window.matchMedia("(any-hover: hover)").matches
        )
          return;
        const { currentTarget: item, clientX: x, clientY: y } = event;
        const previous = pointer.current;
        if (previous && previous.x === x && previous.y === y) return;
        if (
          previous &&
          (previous.item === item ||
            movingTowardPanel(previous, event, panelId))
        ) {
          previous.x = x;
          previous.y = y;
          return;
        }
        pointer.current = { item, x, y, fromX: x, fromY: y };
        if (position !== index) select(position);
      },
      onPointerLeave(event: PointerEvent<HTMLButtonElement>) {
        const group = event.currentTarget.closest("[role=group],ol");
        if (
          !(event.relatedTarget instanceof Element) ||
          !group?.contains(event.relatedTarget)
        )
          pointer.current = null;
      },
      onFocus: () => show(position),
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        show(position);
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
