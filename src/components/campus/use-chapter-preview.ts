"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { usePreview } from "./preview";

// A trip across the open book or along its key can cross other choices on
// the way to the current link. Preview only when the pointer comes to rest.
// A press, keyboard focus, or a touch selection always takes effect at once.
export function useChapterPreview() {
  const { index, show, choice } = usePreview();
  const pending = useRef<number | undefined>(undefined);
  const cancel = useCallback(() => {
    window.clearTimeout(pending.current);
    pending.current = undefined;
  }, []);

  useEffect(() => cancel, [cancel]);

  function select(position: number) {
    cancel();
    show(position);
  }

  function chapterChoice(position: number, panelId: string) {
    const control = choice(position, panelId);
    return {
      ...control,
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        cancel();
        if (
          position === index ||
          event.pointerType === "touch" ||
          event.buttons ||
          !matchMedia("(any-hover: hover)").matches
        )
          return;
        pending.current = window.setTimeout(() => show(position), 120);
      },
      onPointerLeave: cancel,
      onPointerDown: cancel,
      onClick(event: MouseEvent<HTMLButtonElement>) {
        cancel();
        control.onClick(event);
      },
      onFocus: () => select(position),
    };
  }

  return { index, show: select, choice: chapterChoice };
}
