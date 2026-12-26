import { useEffect, useState, useEffectEvent } from "react";

type RequestState<T> = { key: string; value?: T; error?: "refresh" | "retry" };

// Every change of filter, card or viewer invalidates older responses, even
// when requests complete out of order or the browser ignores cancellation.
export function useDeckRequest<T>(
  viewer: string,
  query: string | null,
  delay = 0,
  onData?: (data: T) => void,
) {
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([viewer, query, attempt]);
  const [state, setState] = useState<RequestState<T>>();
  if (state && state.key !== key) setState(undefined);
  const accept = useEffectEvent((request: string, value: T) => {
    if (request !== key) return;
    onData?.(value);
    setState({ key, value });
  });
  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    let disposed = false;
    let timeout: number | undefined;
    const start = window.setTimeout(async () => {
      timeout = window.setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch("/api/student/discover?" + query, {
          credentials: "same-origin",
          headers: { "X-Discover-Viewer": viewer },
          signal: controller.signal,
          cache: "no-store",
          redirect: "error",
        });
        if (!response.ok) {
          if (!disposed)
            setState({
              key,
              error: [401, 403, 409].includes(response.status)
                ? "refresh"
                : "retry",
            });
          return;
        }
        const value = (await response.json()) as T;
        if (!disposed) accept(key, value);
      } catch {
        if (!disposed) setState({ key, error: "retry" });
      } finally {
        window.clearTimeout(timeout);
      }
    }, delay);
    return () => {
      disposed = true;
      window.clearTimeout(start);
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [key, viewer, query, delay]);
  const current = state?.key === key ? state : undefined;
  return {
    value: current?.value,
    error: current?.error,
    retry: () => setAttempt((n) => n + 1),
  };
}
