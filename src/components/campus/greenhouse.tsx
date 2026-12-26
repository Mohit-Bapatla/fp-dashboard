"use client";

import { Check, Flag, Sprout } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { money, type RevenueProgress } from "@/lib/revenue";
import { GardenArt } from "./artwork";
import css from "./greenhouse.module.css";

type Progress = NonNullable<RevenueProgress>;

export function Greenhouse({ revenue }: { revenue: RevenueProgress }) {
  return (
    <div
      className={css.glass}
      style={
        {
          "--power": (revenue?.fill ?? 0) * 100 + "%",
          "--warmth": revenue?.fill ?? 0,
        } as CSSProperties
      }
    >
      <div className={css.house}>
        <GardenArt
          name="greenhouse"
          sizes="(max-width: 699px) 88vw, (max-width: 869px) 460px, (max-width: 1450px) 41vw, 620px"
          eager
        />
        <span className={css.sunlight} aria-hidden />
      </div>
      <article className={css.ticket} aria-labelledby="revenue-title">
        <div className={css.total}>
          <h2 id="revenue-title">
            <Sprout size={18} aria-hidden />
            Total revenue
          </h2>
          {revenue && (
            <p>
              As of{" "}
              <time dateTime={revenue.verifiedOn}>{revenue.verifiedLabel}</time>
            </p>
          )}
        </div>
        {revenue ? (
          <>
            <div className={css.result}>
              <strong
                style={{ "--digits": revenue.amount.length } as CSSProperties}
              >
                {revenue.amount}
              </strong>
              <span className={css.funded}>{revenue.funded}</span>
            </div>
            <PowerRail revenue={revenue} />
            <div className={css.target}>
              <p>
                <time dateTime={revenue.deadline}>{revenue.goalLabel}</time>
              </p>
              <p>{revenue.status}</p>
            </div>
            <details className={css.definition}>
              <summary>What this total includes</summary>
              <p>
                The dated total includes cumulative donations and grants
                received by FP. It excludes pending pledges, in-kind gifts and
                wages paid through workforce partners.
              </p>
            </details>
            {revenue.ended && (
              <p className={css.note}>
                Goal period ended {revenue.deadlineLabel}.
              </p>
            )}
          </>
        ) : (
          <p>Verified revenue is currently unavailable.</p>
        )}
      </article>
    </div>
  );
}

function PowerRail({ revenue }: { revenue: Progress }) {
  const [active, setActive] = useState<number | null>(null);
  const descriptionId = useId();
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (active === null) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape") setActive(null);
    }
    function tap(event: PointerEvent) {
      if (event.target instanceof Node && !rail.current?.contains(event.target))
        setActive(null);
    }
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", tap);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", tap);
    };
  }, [active]);
  return (
    <div className={css.power} ref={rail}>
      <div
        className={css.rail}
        role="progressbar"
        aria-labelledby="revenue-title"
        aria-valuemin={0}
        aria-valuemax={revenue.goalCents / 100}
        aria-valuenow={Math.min(revenue.totalCents, revenue.goalCents) / 100}
        aria-valuetext={
          revenue.amount +
          " of " +
          money(revenue.goalCents, true) +
          ", " +
          revenue.funded +
          " · " +
          revenue.status
        }
      >
        <div className={css.charge} />
      </div>
      {revenue.fill > 0 && revenue.fill < 1 && (
        <span aria-hidden className={css.endpoint} />
      )}
      <div
        className={css.stations}
        role="group"
        aria-label="Revenue milestones"
      >
        {revenue.milestones.map(({ value, label, summary, reached }, i) => (
          <button
            type="button"
            className={css.stop}
            key={value}
            aria-label={label}
            aria-describedby={`${descriptionId}-${i}`}
            data-lit={reached || undefined}
            style={{ left: (value / revenue.goalCents) * 100 + "%" }}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") setActive(i);
            }}
            onPointerLeave={(event) => {
              if (event.currentTarget !== document.activeElement)
                setActive(null);
            }}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              setActive(i);
            }}
          >
            <span className={css.node} aria-hidden>
              {reached ? (
                <Check size={13} strokeWidth={3.5} />
              ) : i === 4 ? (
                <Flag size={13} strokeWidth={2.6} />
              ) : null}
            </span>
            <span className={css.denomination}>{label}</span>
            <span id={`${descriptionId}-${i}`} hidden>
              {summary}
            </span>
            {active === i && (
              <span className={`gd-bubble ${css.bubble}`} aria-hidden>
                {summary}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
