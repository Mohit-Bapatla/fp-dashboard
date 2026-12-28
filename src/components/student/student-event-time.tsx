"use client";

import { useSyncExternalStore } from "react";

const options = {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
} satisfies Intl.DateTimeFormatOptions;

const local = new Intl.DateTimeFormat("en-US", options);
const utc = new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });

const subscribe = () => () => {};
const localFormat = () => local;
const serverFormat = () => utc;

export function EventTimeLabel({ value }: { value: Date }) {
  return useSyncExternalStore(subscribe, localFormat, serverFormat).format(
    value,
  );
}

/** Render a labelled, deterministic UTC instant until the browser can supply its local zone. */
export function StudentEventTime({ value }: { value: Date | null }) {
  const formatter = useSyncExternalStore(subscribe, localFormat, serverFormat);
  if (!value) return <>Not set</>;
  return <time dateTime={value.toISOString()}>{formatter.format(value)}</time>;
}
