"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;

// The first client render matches the static HTML. The next render can rely
// on browser state and attached event handlers.
export function useHydrated() {
  return useSyncExternalStore(subscribe, onClient, onServer);
}
