"use client";

import { useRef, useState, useEffect } from "react";
import { Play, X } from "lucide-react";
import { useHydrated } from "@/hooks/use-hydrated";
import { ModelImage } from "./model-image";
import s from "./theater.module.css";

export function Recording({ embed, title }: { embed: string; title: string }) {
  const [loaded, setLoaded] = useState(false);
  const interactive = useHydrated();
  const player = useRef<HTMLIFrameElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  useEffect(() => {
    if (loaded) player.current?.focus({ preventScroll: true });
    else if (restore.current) {
      opener.current?.focus({ preventScroll: true });
      restore.current = false;
    }
  }, [loaded]);

  return (
    <figure className={s.screen}>
      <div className={s.player}>
        {loaded ? (
          <iframe
            ref={player}
            allow="encrypted-media; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            src={embed}
            title={title + " recording"}
          />
        ) : (
          <button
            type="button"
            ref={opener}
            aria-describedby="player-consent"
            disabled={!interactive}
            onClick={() => setLoaded(true)}
          >
            <ModelImage
              src="/model/atelier/seminar-stage.webp"
              width={1392}
              height={783}
              srcSet="/model/atelier/seminar-stage-sm.webp 768w, /model/atelier/seminar-stage.webp 1392w"
              sizes="(min-width: 1000px) 54vw, 94vw"
              loading="eager"
              fetchPriority="high"
            />
            <span>
              <Play aria-hidden size={18} fill="currentColor" />
              Load the YouTube player
            </span>
          </button>
        )}
      </div>
      <figcaption id="player-consent">
        {loaded ? (
          <button
            type="button"
            onClick={() => {
              restore.current = true;
              setLoaded(false);
            }}
          >
            <X size={16} aria-hidden />
            Close player
          </button>
        ) : (
          <>
            Illustrated stage. Loading the recording connects to YouTube’s
            privacy-enhanced player. You control playback.
          </>
        )}
      </figcaption>
    </figure>
  );
}
