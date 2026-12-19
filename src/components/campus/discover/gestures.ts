import { useEffectEvent, useLayoutEffect, useRef } from "react";

export type Decision = "save" | "skip";

export function threshold(width: number) {
  return Math.min(106, Math.max(60, width * 0.215));
}

function horizontal(x: number, y: number) {
  return Math.abs(x) > 1.45 * Math.abs(y);
}

export function decision(x: number, y: number, width: number): Decision | null {
  if (!horizontal(x, y) || Math.abs(x) < threshold(width)) return null;
  return x > 0 ? "save" : "skip";
}

type WheelResult = { offset: number; action?: Decision } | null;

/** Ignore inertial tails. Reverse swipes, pauses and a renewed acceleration
 * after the delta has decayed signal a new gesture. A vertical scroll never
 * starts a decision, even if the trackpad drifts sideways part way through. */
export class Trackpad {
  private last = -Infinity;
  private offset = 0;
  private direction = 0;
  private blocked = false;
  private low = Infinity;
  private previous = 0;
  private renewed = 0;

  reset() {
    this.last = -Infinity;
    this.direction = this.offset = this.previous = this.renewed = 0;
    this.low = Infinity;
    this.blocked = false;
  }

  push(x: number, y: number, now: number, width: number): WheelResult {
    if (!Number.isFinite(x + y) || width <= 0) return null;
    const gap = now - this.last;
    if (gap > (this.direction ? 310 : 200)) this.reset();
    this.last = now;

    if (!horizontal(x, y)) {
      if (Math.abs(y) > 1.5) this.blocked = true;
      return null;
    }
    if (this.blocked) return null;

    const distance = Math.abs(x);
    if (this.direction) {
      const reversed = Math.sign(x) !== this.direction;
      const accelerated =
        this.low <= 10 &&
        distance > Math.max(this.previous * 1.35, this.low * 1.6, 3);
      if (
        this.renewed &&
        (Math.sign(this.renewed) !== Math.sign(x) ||
          (!reversed && distance < this.previous * 0.7))
      ) {
        this.renewed = 0;
      }
      if (reversed || accelerated || this.renewed) this.renewed += x;
      this.low = Math.min(this.low, distance);
      this.previous = distance;

      if (Math.abs(this.renewed) < 16) return { offset: 0 };
      this.offset = this.renewed;
      this.direction = this.renewed = 0;
    } else {
      this.offset += x;
    }

    const action = decision(this.offset, 0, width);
    if (!action) return { offset: this.offset };

    this.direction = Math.sign(this.offset);
    this.low = this.previous = distance;
    this.offset = 0;
    return { offset: this.direction * threshold(width), action };
  }
}

type PointerStart = {
  id: number;
  x: number;
  y: number;
  dragging: boolean;
};

const interactive =
  "a:not([data-card-title]), button, input, label, select, textarea, [contenteditable]";

export function useSwipe(
  cardId: string | undefined,
  onDecision: (action: Decision, offset: number) => void,
) {
  const surface = useRef<HTMLDivElement>(null);
  const decide = useEffectEvent(onDecision);
  const release = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    const element = surface.current;
    if (!element) return;
    const area = element;
    const trackpad = new Trackpad();
    let pointer: PointerStart | null = null;
    let width = area.clientWidth;
    let frame = 0;
    let offset = 0;
    let settle = 0;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function clear() {
      pointer = null;
      window.clearTimeout(settle);
      cancelAnimationFrame(frame);
      frame = offset = 0;
      area.style.removeProperty("--drag-x");
      area.style.removeProperty("--tilt");
      area.style.removeProperty("--intent");
      delete area.dataset.direction;
    }

    function cancel() {
      clear();
      trackpad.reset();
    }

    // Pointer and wheel events update the compositor once per frame. React
    // only needs to render after the student makes a decision.
    function move(x: number) {
      offset = x;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        area.dataset.direction = offset > 0 ? "save" : "skip";
        const intensity = Math.min(1, Math.abs(offset) / threshold(width));
        area.style.setProperty("--intent", String(intensity));
        if (!motion.matches) {
          area.style.setProperty("--drag-x", offset + "px");
          area.style.setProperty(
            "--tilt",
            Math.max(-8, Math.min(offset * 0.034, 8)) + "deg",
          );
        }
      });
    }

    function shouldIgnore(event: PointerEvent | WheelEvent) {
      return (
        !area.dataset.card ||
        event.defaultPrevented ||
        event.clientX < 24 ||
        event.clientX > innerWidth - 24 ||
        (event.target instanceof Element && event.target.closest(interactive))
      );
    }

    function pointerDown(event: PointerEvent) {
      if (!event.isPrimary || pointer) return cancel();
      if (event.button !== 0 || shouldIgnore(event)) return;
      cancel();
      width = area.clientWidth;
      pointer = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        dragging: false,
      };
    }

    function pointerMove(event: PointerEvent) {
      if (!pointer || event.pointerId !== pointer.id) return;
      const x = event.clientX - pointer.x;
      const y = event.clientY - pointer.y;
      if (!pointer.dragging) {
        if (Math.hypot(x, y) < 6) return;
        if (!horizontal(x, y)) return cancel();
        try {
          area.setPointerCapture(event.pointerId);
        } catch {
          return cancel();
        }
        pointer.dragging = true;
      }
      move(x);
    }

    function pointerUp(event: PointerEvent) {
      if (!pointer || event.pointerId !== pointer.id) return;
      const x = event.clientX - pointer.x;
      const y = event.clientY - pointer.y;
      const action = pointer.dragging && decision(x, y, width);
      clear();
      if (action) decide(action, x);
    }

    function pointerEnd(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId) return;
      if (event.type === "lostpointercapture" && event.target !== area) return;
      if (event.type === "pointerleave" && area.hasPointerCapture(pointer.id))
        return;
      cancel();
    }

    function wheel(event: WheelEvent) {
      if (
        pointer ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        event.deltaZ ||
        shouldIgnore(event)
      ) {
        return;
      }
      width = area.clientWidth;
      const unit =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width : 1;
      const result = trackpad.push(
        -event.deltaX * unit,
        event.deltaY * unit,
        performance.now(),
        width,
      );
      if (!result) return clear();
      if (event.cancelable) event.preventDefault();
      if (result.action) {
        clear();
        decide(result.action, result.offset);
      } else if (result.offset) {
        move(result.offset);
        window.clearTimeout(settle);
        settle = window.setTimeout(clear, 200);
      }
    }

    function keyDown(event: KeyboardEvent) {
      if (event.key === "Escape") cancel();
    }

    release.current = clear;
    const controller = new AbortController();
    const { signal } = controller;
    area.addEventListener("pointerdown", pointerDown, { signal });
    area.addEventListener("pointermove", pointerMove, { signal });
    area.addEventListener("pointerup", pointerUp, { signal });
    area.addEventListener("pointerleave", pointerEnd, { signal });
    area.addEventListener("pointercancel", pointerEnd, { signal });
    area.addEventListener("lostpointercapture", pointerEnd, { signal });
    area.addEventListener("wheel", wheel, { passive: false, signal });
    window.addEventListener("blur", cancel, { signal });
    window.addEventListener("keydown", keyDown, { signal });
    window.addEventListener("resize", cancel, { signal });
    document.addEventListener("visibilitychange", cancel, { signal });
    motion.addEventListener("change", cancel, { signal });
    return () => {
      controller.abort();
      release.current = null;
      cancel();
    };
  }, []);

  // Keep the trackpad recognizer alive across cards to suppress momentum.
  // Clear only stale visual feedback on history and keyboard navigation.
  useLayoutEffect(() => {
    release.current?.();
  }, [cardId]);

  return surface;
}
