"use client";
import { useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";
import { widgetSnippet } from "@/lib/public/collections";
import { siteConfig } from "@/lib/site-config";

const subscribe = () => () => {};
function useShareUrl(path: string) {
  return (
    useSyncExternalStore(
      subscribe,
      () => location.origin,
      () => siteConfig.url,
    ) + path
  );
}
export function CopyLink({ path }: { path: string }) {
  const url = useShareUrl(path);
  const [result, setResult] = useState("");
  return (
    <div className="my-3">
      <button
        type="button"
        className="min-h-11 font-bold text-primary underline underline-offset-4"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setResult("Link copied");
          } catch {
            setResult("Select the link to copy it");
          }
        }}
      >
        Copy link
      </button>
      <span role="status" className="ml-2 text-sm">
        {result}
      </span>
      {result.startsWith("Select") && (
        <input
          readOnly
          aria-label="Public URL"
          className="w-full border p-2"
          onFocus={(e) => e.target.select()}
          value={url}
        />
      )}
    </div>
  );
}

export function ShareTools({ path, count }: { path: string; count: number }) {
  const url = useShareUrl(path);
  return (
    <aside className="min-w-0 rounded-3xl bg-muted p-6">
      <h2 className="font-display text-3xl">Ready to share</h2>
      <p className="my-2 text-sm">
        {count
          ? "This collection reflects current listings each time it opens."
          : "This code opens the full directory."}{" "}
        Anyone with the link can view it.
      </p>
      <QRCodeSVG
        title="Scan to open FP Discover"
        className="mx-auto my-4 h-auto w-full max-w-72"
        marginSize={4}
        size={288}
        fgColor="#073c2b"
        value={url}
      />
      <a href={url} className="text-sm underline [overflow-wrap:anywhere]">
        {url}
      </a>
      <CopyLink path={path} />
      <details>
        <summary className="cursor-pointer py-3 font-bold">
          Embed on a school website
        </summary>
        <label className="text-sm">
          Copy this HTML into your site. It needs no scripts or tracking pixels.
          <textarea
            className="my-3 w-full rounded-lg border bg-background p-3 font-mono text-xs"
            rows={6}
            readOnly
            onFocus={(e) => e.target.select()}
            value={widgetSnippet(url, count)}
          />
        </label>
      </details>
      <button
        className="fp-button fp-button-secondary print:hidden"
        type="button"
        onClick={() => window.print()}
      >
        Print QR code
      </button>
    </aside>
  );
}
