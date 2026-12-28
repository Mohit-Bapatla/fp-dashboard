"use client";

import { Check, Copy, ChevronDown, Printer } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";
import { widgetSnippet } from "@/lib/public/collections";
import s from "./shortlist.module.css";

const subscribe = () => () => {};
const getOrigin = () => location.origin;
const pendingOrigin = () => "";

export function CopyLink({
  path,
  label = "Copy link",
}: {
  path: string;
  label?: string;
}) {
  // Reset feedback when a different selection replaces this one, including
  // a change in the referral code. Never resolve a stale request into it.
  return <CopyAction path={path} key={path} label={label} />;
}

function CopyAction({ path, label }: { path: string; label: string }) {
  const [state, setState] = useState<"idle" | "pending" | "copied" | "select">(
    "idle",
  );
  const field = useRef<HTMLInputElement>(null);
  return (
    <div className={s.copy}>
      <button
        type="button"
        disabled={state === "pending"}
        onClick={async () => {
          try {
            setState("pending");
            await navigator.clipboard.writeText(location.origin + path);
            setState("copied");
          } catch {
            setState("select");
            requestAnimationFrame(() => {
              field.current?.focus();
              field.current?.select();
            });
          }
        }}
      >
        {state === "copied" ? (
          <Check aria-hidden size={18} />
        ) : (
          <Copy aria-hidden size={17} />
        )}
        {label}
      </button>
      <span role="status">
        {state === "copied"
          ? "Link copied"
          : state === "select"
            ? "Select the link to copy it"
            : ""}
      </span>
      {state === "select" && (
        <input
          ref={field}
          readOnly
          aria-label="Public URL"
          onFocus={(e) => e.currentTarget.select()}
          value={location.origin + path}
        />
      )}
    </div>
  );
}

export function ShareTools({ path, count }: { path: string; count: number }) {
  // Never show a production QR code or snippet in a protected preview, even
  // briefly, while React is hydrating. A relative link is always usable.
  const origin = useSyncExternalStore(subscribe, getOrigin, pendingOrigin);
  const url = origin + path;
  return (
    <aside id="print-sheet" className={s.slip} aria-labelledby="slip-title">
      <div className={s.ticket}>
        <div className={s.mast}>
          <strong>Future Physicians</strong>
          <span>{count ? count + " selected" : "Full directory"}</span>
        </div>
        <h2 id="slip-title">
          {count ? "Your shortlist" : "The full directory"}
        </h2>
        <p>
          {count
            ? "Scan the code or open the link to see which programs are still available."
            : "Scan the code or open the link to browse all current healthcare opportunities."}
        </p>
        <div className={s.qr}>
          {origin ? (
            <QRCodeSVG
              title="Scan to open FP Discover"
              marginSize={4}
              size={360}
              fgColor="#073c2b"
              value={url}
            />
          ) : (
            <p>The QR code loads with JavaScript.</p>
          )}
        </div>
        <a
          className={s.address}
          href={path}
          aria-label={`${count ? "Open the shared shortlist" : "Open the opportunity directory"} · ${url}`}
        >
          {url}
        </a>
      </div>
      <div className={s.output}>
        <div className={s.actions}>
          <CopyLink
            path={path}
            label={
              count ? `Copy shortlist link (${count})` : "Copy directory link"
            }
          />
          <button type="button" onClick={() => window.print()}>
            <Printer size={17} aria-hidden />
            Print QR code
          </button>
        </div>
        {origin && (
          <details>
            <summary>
              Embed on a school website <ChevronDown size={18} aria-hidden />
            </summary>
            <label>
              Copy this HTML into your site. It needs no scripts or tracking
              pixels.
              <textarea
                rows={6}
                readOnly
                onFocus={(e) => e.currentTarget.select()}
                value={widgetSnippet(url, count)}
              />
            </label>
          </details>
        )}
      </div>
    </aside>
  );
}
