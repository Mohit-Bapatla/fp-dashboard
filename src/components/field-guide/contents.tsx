"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import s from "./contents.module.css";

type Entry = { id: string; title: string };

export function Contents({
  items,
  label = "In this guide",
}: {
  items: Entry[];
  label?: string;
}) {
  const [active, setActive] = useState(items[0]?.id);
  const meter = useRef<HTMLDivElement>(null);
  const contents = useRef<HTMLElement>(null);

  // Follow the reading position inside a short index without moving the page,
  // stealing focus or scrolling away from a keyboard user choosing another link.
  useEffect(() => {
    const nav = contents.current;
    if (!nav || nav.contains(document.activeElement)) return;
    const link = nav.querySelector<HTMLElement>(`.${s.rail} a[aria-current]`);
    if (!link || !link.offsetHeight) return;
    const box = link.getBoundingClientRect();
    const viewport = nav.getBoundingClientRect();
    if (box.top < viewport.top) nav.scrollTop += box.top - viewport.top - 4;
    else if (box.bottom > viewport.bottom)
      nav.scrollTop += box.bottom - viewport.bottom + 4;
  }, [active]);

  useEffect(() => {
    const sections = items
      .map(({ id }) => document.getElementById(id))
      .filter((node): node is HTMLElement => node !== null);
    if (!sections.length) return;
    const mast = document.querySelector(".fp-mast");
    let frame = 0;
    let current = "";
    let headerHeight = 0;
    function measure() {
      frame = 0;
      // An enlarged wordmark can make the sticky mast taller than its CSS minimum.
      const height = mast?.getBoundingClientRect().height;
      if (height && height !== headerHeight) {
        headerHeight = height;
        contents.current?.style.setProperty("--reading-mast", height + "px");
      }
      const offset = (height ?? 84) + 32;
      const corners = sections.map((node) => node.getBoundingClientRect());
      let index = corners.length - 1;
      while (index > 0 && corners[index].top > offset) index--;
      const id = sections[index].id;
      if (current !== id) {
        current = id;
        setActive(id);
      }
      const start = corners[0].top;
      const end = corners[corners.length - 1].bottom;
      const progress = Math.min(
        1,
        Math.max(0, (offset - start) / Math.max(1, end - start)),
      );
      if (meter.current)
        meter.current.style.transform = "scaleX(" + progress + ")";
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    if (mast) observer.observe(mast);
    sections.forEach((section) => observer.observe(section));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [items]);

  const links = (
    <ol>
      {items.map((item) => (
        <li key={item.id}>
          <a
            href={"#" + item.id}
            aria-current={active === item.id ? "location" : undefined}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              const disclosure = event.currentTarget.closest("details");
              if (disclosure) disclosure.open = false;
            }}
          >
            {item.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <nav ref={contents} aria-label={label} className={s.contents}>
      <div className={s.track} aria-hidden>
        <div ref={meter} />
      </div>
      <div className={s.rail}>
        <p>{label}</p>
        {links}
      </div>
      <details>
        <summary>
          {label} <ChevronDown size={18} aria-hidden />
        </summary>
        {links}
      </details>
    </nav>
  );
}
