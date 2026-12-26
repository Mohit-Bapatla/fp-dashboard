"use client";
import { usePathname } from "next/navigation";
import { useState, useEffect, useSyncExternalStore } from "react";
import {
  acquisitionChannel,
  insightPage,
  measurementSeconds,
  referralCandidate,
  type InsightEvent,
} from "@/lib/analytics/discover-events";

const key = "fp-insights";
const privacySignal = () =>
  navigator.doNotTrack === "1" ||
  ("globalPrivacyControl" in navigator &&
    navigator.globalPrivacyControl === true);
const changed = "fp-insights-choice";
function browserPreference() {
  if (privacySignal()) return "signal";
  try {
    const expiration = Number(localStorage.getItem(key));
    return Number.isFinite(expiration) && expiration > Date.now()
      ? expiration
      : "off";
  } catch {
    return "unavailable";
  }
}

function subscribeToPreference(update: () => void) {
  let timer: number | undefined;
  const refresh = () => {
    clearTimeout(timer);
    const expiration = browserPreference();
    if (typeof expiration === "number") {
      // A 31-day preference can exceed the longest supported browser timeout.
      timer = window.setTimeout(
        refresh,
        Math.min(2_147_483_647, expiration - Date.now() + 1),
      );
    }
    update();
  };
  const storage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) refresh();
  };
  window.addEventListener("storage", storage);
  window.addEventListener(changed, refresh);
  window.addEventListener("pageshow", refresh);
  window.addEventListener("focus", refresh);
  refresh();
  return () => {
    clearTimeout(timer);
    window.removeEventListener("storage", storage);
    window.removeEventListener(changed, refresh);
    window.removeEventListener("pageshow", refresh);
    window.removeEventListener("focus", refresh);
  };
}

const serverPreference = () => "unknown" as const;
function request(data: Record<string, unknown>) {
  return fetch("/api/discover-visit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
    referrerPolicy: "no-referrer",
    keepalive: true,
  });
}
async function pulse(event: InsightEvent) {
  try {
    const expiration = Number(localStorage.getItem(key));
    if (!Number.isFinite(expiration) || expiration <= new Date().getTime())
      return;
    if (privacySignal()) {
      localStorage.removeItem(key);
      window.dispatchEvent(new Event(changed));
      await request({ event: "forget" });
      return;
    }
    const query = new URLSearchParams(location.search);
    const source = acquisitionChannel(
      query.get("utm_source") ||
        (document.referrer &&
        new URL(document.referrer).origin !== location.origin
          ? "external"
          : "direct"),
    );
    const res = await request({
      event,
      source,
      ref: referralCandidate(query.get("ref")),
    });
    if (res.status === 403) {
      localStorage.removeItem(key);
      window.dispatchEvent(new Event(changed));
    }
  } catch {
    /* Measurement is optional, including in browsers that restrict storage. */
  }
}
export function DiscoverInsights() {
  const path = usePathname();
  useEffect(() => {
    const event = insightPage(path);
    if (!event) return;
    void pulse(event);
    const click = (e: MouseEvent) => {
      if (
        !e.defaultPrevented &&
        e.target instanceof Element &&
        e.target.closest('a[data-discover="application-click"]')
      )
        void pulse("outbound");
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, [path]);
  return null;
}
export function InsightsChoice() {
  const preference = useSyncExternalStore<
    ReturnType<typeof browserPreference> | "unknown"
  >(subscribeToPreference, browserPreference, serverPreference);
  const [message, set] = useState("");
  const [pending, setPending] = useState(false);
  async function choose(on: boolean) {
    setPending(true);
    set("");
    try {
      const agree = on && !privacySignal();
      localStorage.removeItem(key);
      if (agree) localStorage.setItem(key, "0");
      const result = await request(
        agree ? { event: "consent", adult: true } : { event: "forget" },
      );
      if (!result.ok) {
        set(
          agree
            ? "Measurement remains off. Check your account eligibility and browser privacy settings."
            : "Could not remove saved visits. Please retry.",
        );
        return;
      }
      if (agree)
        localStorage.setItem(
          key,
          String(new Date().getTime() + measurementSeconds * 1000),
        );
      set(
        agree
          ? "Preference saved for up to 31 days."
          : on
            ? "Your browser’s privacy setting keeps measurement off."
            : "Records for the current browser ID have been removed.",
      );
    } catch {
      set(
        "Could not save this change. Check your connection and browser storage, then try again.",
      );
    } finally {
      window.dispatchEvent(new Event(changed));
      setPending(false);
    }
  }
  return (
    <div className="space-y-3">
      <p>
        Optional FP Discover measurement is off by default. Adults can allow a
        random browser cookie and a local preference for up to 31 days. Do Not
        Track and Global Privacy Control override permission.
      </p>
      <p>
        We count visits, acquisition channels, referrals, listing views and
        clicks on application links. For signed-in students, we check for new
        registrations, saves or application records. We store a browser code and
        a coded referral when available. Visit records exclude names, account
        IDs, search text and page addresses.
      </p>
      <p>
        Daily cleanup is designed to remove visit records after 64 days. Turning
        measurement off clears the current browser ID and its visits. Aggregated
        reports may remain. Use Data requests for help.
      </p>
      <p className="text-sm" aria-live="polite" aria-atomic="true">
        <strong>Measurement choice on this browser</strong>
        {" · "}
        {pending
          ? "Saving…"
          : preference === "unknown"
            ? "Checking browser preference…"
            : preference === "unavailable"
              ? "Can’t read browser storage."
              : preference === "signal"
                ? "Off by browser privacy setting."
                : preference === "off"
                  ? "Off"
                  : "Allowed until " +
                    new Date(preference).toLocaleDateString("en-US", {
                      dateStyle: "medium",
                    })}
      </p>
      <noscript>JavaScript is needed to check or change this choice.</noscript>
      <div
        className="flex flex-wrap items-stretch gap-3 py-2"
        role="group"
        aria-label="Optional visit measurement"
      >
        {[true, false].map((on) => (
          <button
            type="button"
            disabled={pending || preference === "unknown"}
            key={String(on)}
            className="min-h-12 min-w-0 flex-1 basis-48 rounded-full border border-primary bg-background px-4 py-2 text-base font-bold text-primary hover:bg-muted disabled:cursor-default disabled:opacity-70"
            onClick={() => void choose(on)}
          >
            {on ? "I’m 18+ and agree" : "Turn off"}
          </button>
        ))}
      </div>
      <p role="status">{message}</p>
    </div>
  );
}
