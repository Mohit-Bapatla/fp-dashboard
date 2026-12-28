"use client";

import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { ModelImage } from "@/components/campus/model-image";
import type { Destination } from "@/components/marketing/discovery";
import { IndexSearch, indexFilter } from "./search";
import s from "./library.module.css";

type Group = {
  heading: string;
  label: string;
  id: string;
  art: string;
  links: Destination[];
};

export function Library({
  groups,
  description,
}: {
  groups: Group[];
  description: string;
}) {
  const [search, setSearch] = useState("");
  const matches = indexFilter(search);
  const results = groups
    .map((group) => ({
      ...group,
      links: group.links.filter((item) =>
        matches(
          [group.heading, group.label, item.title, item.detail].join(" "),
        ),
      ),
    }))
    .filter((g) => g.links.length);
  const count = results.reduce((acc, group) => acc + group.links.length, 0);
  return (
    <div className={"fp-studio " + s.library}>
      <header className={s.cover}>
        <div className={s.frame}>
          <div className={s.lead}>
            <EmphasizedHeading
              as="h1"
              before="Student"
              emphasis="field guides"
            />
            <p>{description}</p>
            <IndexSearch
              label="Search field guides"
              placeholder="Search the guides"
              value={search}
              onChange={setSearch}
            />
          </div>
          <div className={s.shelf} aria-hidden>
            <picture className="contents">
              <source type="image/avif" srcSet="/model/compact/shelf.avif" />
              <ModelImage
                loading="eager"
                fetchPriority="high"
                width={830}
                height={245}
                src="/model/guide/shelf.webp"
                srcSet="/model/guide/shelf-sm.webp 425w, /model/guide/shelf.webp 830w"
                sizes="(min-width: 880px) 44vw, 92vw"
              />
            </picture>
          </div>
        </div>
      </header>
      <div className={s.contents}>
        <div className={s.frame}>
          <p role="status" aria-atomic="true">
            {count} {count === 1 ? "guide" : "guides"}
            {search.trim() ? " found" : ""}
          </p>
          {results.length > 0 && (
            <nav aria-label="Guide topics">
              {results.map((group) => (
                <a key={group.id} href={"#" + group.id}>
                  {group.label}
                  <ArrowDown aria-hidden size={16} />
                </a>
              ))}
            </nav>
          )}
          <Link href="/explore">
            Opportunity collections <ArrowUpRight aria-hidden size={17} />
          </Link>
        </div>
      </div>
      <div className={s.frame}>
        {results.map((group) => (
          <section
            key={group.id}
            id={group.id}
            aria-labelledby={group.id + "-heading"}
            className={s.chapter}
          >
            <header>
              <ModelImage
                loading="lazy"
                width={196}
                height={196}
                src={"/model/guide/" + group.art + ".webp"}
              />
              <h2 id={group.id + "-heading"}>{group.heading}</h2>
            </header>
            <ul>
              {group.links.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} prefetch={false}>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.detail}</p>
                    </div>
                    <ArrowRight size={23} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!count && (
          <section className={s.empty}>
            <h2>No guides match that search.</h2>
            <p>Try a topic like “volunteering” or “research”.</p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                document
                  .querySelector<HTMLInputElement>(
                    'input[aria-label="Search field guides"]',
                  )
                  ?.focus();
              }}
            >
              Show all guides
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
