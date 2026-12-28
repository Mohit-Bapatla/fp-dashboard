"use client";

import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import Link from "next/link";
import { useState, useRef } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronDown } from "lucide-react";
import { ModelImage } from "@/components/campus/model-image";
import { IndexSearch, indexFilter } from "./search";
import s from "./atlas.module.css";

type Region = {
  href: string;
  title: string;
  code?: string;
  count: number;
  hosts: number;
};
type Group = { label: string; heading: string; links: Region[] };

export function Atlas({
  groups,
  description,
}: {
  groups: Group[];
  description: string;
}) {
  const [search, setSearch] = useState("");
  const [focus, setFocus] = useState("");
  const [order, setOrder] = useState("name");
  const start = useRef<HTMLDivElement>(null);
  const matches = indexFilter(search);
  const prepared = groups.map((group) => ({
    ...group,
    links: group.links.filter(({ title, code }) =>
      matches([title, code, group.heading].join(" ")),
    ),
  }));
  const total = prepared.reduce((n, g) => n + g.links.length, 0);
  const results = prepared.filter(
    (group) => group.links.length && (!focus || group.label === focus),
  );
  const count = results.reduce((n, g) => n + g.links.length, 0);
  function choose(label: string) {
    setFocus(label);
    // Users can change topic from the sticky desktop rail far down the
    // state list. Bring them back to the heading without moving focus.
    if (start.current && start.current.getBoundingClientRect().top < 0) {
      start.current.scrollIntoView({ block: "start" });
    }
  }

  return (
    <div className={"fp-studio " + s.atlas}>
      <header className={s.map}>
        <div className={s.frame}>
          <div className={s.greeting}>
            <EmphasizedHeading
              as="h1"
              before="Explore by interest"
              emphasis="and location"
            />
            <p>{description}</p>
            <Link className="fp-button" href="/opportunities">
              Search all opportunities <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
        </div>
        <picture className="contents">
          <source
            type="image/avif"
            media="(max-width: 800px)"
            srcSet="/model/compact/contours.avif"
          />
          <ModelImage
            width={1902}
            height={827}
            loading="eager"
            fetchPriority="high"
            src="/model/atelier/contours.webp"
            srcSet="/model/atelier/contours-sm.webp 860w, /model/atelier/contours.webp 1902w"
            sizes="(min-width: 900px) 60vw, 100vw"
          />
        </picture>
      </header>
      <div
        ref={start}
        id="collection-search"
        className={s.frame + " " + s.directory}
      >
        <div className={s.filters}>
          <h2>Collections</h2>
          <IndexSearch
            label="Search collections"
            placeholder="Topic or state"
            value={search}
            onChange={(value) => {
              setSearch(value);
              choose("");
            }}
          />
          <div role="group" aria-label="Filter by topic">
            {[
              { label: "All", count: total },
              ...prepared.map((g) => ({
                label: g.label,
                count: g.links.length,
              })),
            ].map((item) => {
              const label = item.label === "All" ? "" : item.label;
              const selected = label === focus;
              return (
                <button
                  type="button"
                  key={item.label}
                  aria-pressed={selected}
                  onClick={() => choose(label)}
                >
                  {selected && <Check size={15} aria-hidden />}
                  {item.label}
                  <span>{item.count}</span>
                </button>
              );
            })}
          </div>
          <div role="status" aria-atomic="true" className="sr-only">
            {count} {count === 1 ? "collection" : "collections"} shown
          </div>
        </div>
        <div className={s.lists}>
          {results.map((group) => {
            const states = !!group.links[0].code;
            const links =
              states && order === "size"
                ? [...group.links].sort((a, b) => b.count - a.count)
                : group.links;
            const largest = Math.max(...links.map((link) => link.count));
            return (
              <section
                key={group.heading}
                id={states ? "locations" : undefined}
              >
                <header>
                  <h2>{group.heading}</h2>
                  {states && (
                    <a className={s.jump} href="#collection-search">
                      Find a state
                    </a>
                  )}
                  {states && (
                    <label className={s.order}>
                      <select
                        aria-label="Order states by"
                        value={order}
                        onChange={(e) => setOrder(e.target.value)}
                      >
                        <option value="name">A to Z</option>
                        <option value="size">Most listings</option>
                      </select>
                      <ChevronDown size={17} aria-hidden />
                    </label>
                  )}
                </header>
                {states && (
                  <p>
                    In-person and hybrid options only. A longer line means more
                    listings.
                  </p>
                )}
                <ul className={states ? s.regions : undefined}>
                  {links.map((link) => (
                    <li key={link.href}>
                      <Link prefetch={false} href={link.href}>
                        {link.code && (
                          <span aria-hidden className={s.code}>
                            {link.code}
                          </span>
                        )}
                        <div>
                          <h3>{link.title}</h3>
                          <span>
                            {link.count} listings <span aria-hidden>·</span>{" "}
                            {link.hosts} hosts
                          </span>
                          {link.code && (
                            <span className={s.bar} aria-hidden>
                              <span
                                style={{
                                  width: (100 * link.count) / largest + "%",
                                }}
                              />
                            </span>
                          )}
                        </div>
                        <ArrowRight size={18} aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          {!results.length && (
            <section>
              <h2>No matching collections</h2>
              <p>
                Some locations have individual listings but no collection yet.
                Try another topic or{" "}
                <Link className={s.text} href="/opportunities">
                  search the full directory
                </Link>
                .
              </p>
              <button
                className={s.reset}
                type="button"
                onClick={() => {
                  setSearch("");
                  choose("");
                  start.current?.querySelector("input")?.focus();
                }}
              >
                Clear filters
              </button>
            </section>
          )}
        </div>
      </div>
      <nav className={s.more} aria-label="Plan your next step">
        <div className={s.frame}>
          <h2>Plan your next step</h2>
          {[
            { href: "/resources", title: "Student field guides" },
            { href: "/opportunities/guides", title: "Opportunity guides" },
            { href: "/programs", title: "Explore programs" },
            { href: "/chapters", title: "Join or start a chapter" },
            { href: "/events", title: "Events and recordings" },
          ].map((item) => (
            <Link key={item.href} href={item.href}>
              {item.title} <ArrowUpRight size={17} aria-hidden />
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
