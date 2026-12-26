"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { ModelImage } from "@/components/campus/model-image";
import { photos } from "@/components/campus/photos";
import s from "./advice.module.css";

type Topic = {
  title: string;
  count: number;
  slug: string;
  intro: string;
  tip: string;
};
const subjects: Record<string, keyof typeof photos> = {
  "high-school-medical-internships": "labcoach",
  "paid-high-school-research": "lab",
  "summer-hospital-internships": "clinic",
  "physician-shadowing": "clinic",
  "remote-health-research": "researcher",
  "healthcare-scholarships": "together",
  "undergraduate-medical-research": "lab",
};

export function Advice({ topics }: { topics: Topic[] }) {
  const [selected, setSelected] = useState(0);
  const active = topics[selected] ?? topics[0];
  if (!active)
    return (
      <p className={s.empty}>
        No guides have enough current listings yet. Check the full directory for
        individual openings.
      </p>
    );
  const photo = subjects[active.slug] ?? "lawn";
  return (
    <div className={s.index}>
      <ul>
        {topics.map((topic, i) => (
          <li
            key={topic.slug}
            data-selected={topic === active}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") setSelected(i);
            }}
            onFocus={() => setSelected(i)}
          >
            <Link href={"/opportunities/guides/" + topic.slug} prefetch={false}>
              <div>
                <div className={s.title}>
                  <h2>{topic.title}</h2>
                  <ArrowUpRight size={21} aria-hidden />
                </div>
                <p>{topic.intro}</p>
                <strong>{topic.count} current listings</strong>
              </div>
            </Link>
            <details name="application-advice">
              <summary>
                Before you apply <ChevronDown size={17} aria-hidden />
              </summary>
              <p>{topic.tip}</p>
            </details>
          </li>
        ))}
      </ul>
      <aside className={s.pointer}>
        <ModelImage
          key={photo}
          src={"/model/" + photo + ".webp"}
          width={photos[photo].width}
          height={photos[photo].height}
          alt={photos[photo].alt}
        />
        <div>
          <h2>Before you apply</h2>
          <p className={s.note} key={active.slug}>
            {active.tip}
          </p>
          <p className={s.caption}>{active.title}</p>
        </div>
      </aside>
    </div>
  );
}
