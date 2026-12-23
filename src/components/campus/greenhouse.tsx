"use client";

import { Check, Flag, Sprout } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { money, type RevenueProgress } from "@/lib/revenue";
import { GardenArt } from "./shared";

type Progress = NonNullable<RevenueProgress>;

export function Greenhouse({ revenue }: { revenue: RevenueProgress }) {
  const glass = useRef<HTMLDivElement>(null);
  const amount = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const root = glass.current;
    const readout = amount.current;
    if (!root || !readout || !revenue || !revenue.totalCents) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches || !("IntersectionObserver" in window)) return;
    const marks = root.querySelectorAll<HTMLButtonElement>(".gd-stop");
    let frame = 0;
    const draw = (fraction: number) => {
      const cents = Math.round(revenue.totalCents * fraction);
      readout.textContent = money(cents);
      root.style.setProperty(
        "--power",
        Math.min(1, cents / revenue.goalCents) * 100 + "%",
      );
      root.style.setProperty(
        "--warmth",
        String(Math.min(1, cents / revenue.goalCents)),
      );
      marks.forEach((mark, i) =>
        mark.toggleAttribute("data-lit", cents >= revenue.milestones[i].value),
      );
    };
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        watch.disconnect();
        const start = performance.now();
        const tick = (time: number) => {
          const t = Math.min(1, Math.max(0, (time - start) / 1240));
          draw(1 - Math.pow(1 - t, 3) * (1 + 3 * t));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.15 },
    );
    const finish = () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
      draw(1);
    };
    draw(0);
    watch.observe(readout);
    root.addEventListener("focusin", finish);
    root.addEventListener("pointerdown", finish);
    reduce.addEventListener("change", finish);
    return () => {
      finish();
      root.removeEventListener("focusin", finish);
      root.removeEventListener("pointerdown", finish);
      reduce.removeEventListener("change", finish);
    };
  }, [revenue]);

  return (
    <div
      className="gd-glass"
      ref={glass}
      style={
        {
          "--power": (revenue?.fill ?? 0) * 100 + "%",
          "--warmth": revenue?.fill ?? 0,
        } as CSSProperties
      }
    >
      <div className="gd-house">
        <GardenArt
          name="greenhouse"
          sizes="(max-width: 790px) 92vw, (max-width: 1300px) 46vw, 534px"
          eager
        />
        <span className="gd-sunlight" aria-hidden />
      </div>
      <article className="gd-ticket" aria-labelledby="revenue-title">
        <div className="gd-total">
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
            <div className="gd-result">
              <strong
                style={{ "--digits": revenue.amount.length } as CSSProperties}
              >
                <span aria-hidden ref={amount}>
                  {revenue.amount}
                </span>
                <span className="sr-only">{revenue.amount}</span>
              </strong>
              <span className="gd-funded">{revenue.funded}</span>
            </div>
            <PowerRail revenue={revenue} />
            <div className="gd-target">
              <p>
                <time dateTime={revenue.deadline}>{revenue.goalLabel}</time>
              </p>
              <p>{revenue.status}</p>
            </div>
            {revenue.ended && (
              <p className="gd-note">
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
    <div className="gd-power" ref={rail}>
      <div
        className="gd-rail"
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
        <div className="gd-charge" />
      </div>
      <div className="gd-stations" role="group" aria-label="Revenue milestones">
        {revenue.milestones.map(({ value, label, summary, reached }, i) => (
          <button
            type="button"
            className="gd-stop"
            key={value}
            aria-label={summary}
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
            <span className="gd-node" aria-hidden>
              {reached ? (
                <Check size={13} strokeWidth={3.5} />
              ) : i === 4 ? (
                <Flag size={13} strokeWidth={2.6} />
              ) : null}
            </span>
            <span className="gd-denomination">{label}</span>
            {active === i && (
              <span className="gd-bubble" aria-hidden>
                {summary}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
