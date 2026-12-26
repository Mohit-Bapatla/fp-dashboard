"use client";

import { useEffect, useRef } from "react";

/**
 * An action that returns validation errors still resolves, so React resets the
 * native form during its commit. A JSX onReset handler can miss that event.
 * Keep selections in sync with what the student is reviewing until navigation
 * or refreshed server defaults replace the controls.
 */
export function useRetainedForm() {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const form = ref.current;
    const retain = (event: Event) => event.preventDefault();
    form?.addEventListener("reset", retain);
    return () => form?.removeEventListener("reset", retain);
  }, []);
  return ref;
}
