"use client";

import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  GraduationCap,
  HandHeart,
  Hospital,
  Image as ImageIcon,
  Landmark,
  List,
  Map as MapIcon,
  MapPin,
  MicVocal,
  Microscope,
  MoveRight,
  Radio,
} from "lucide-react";
import { destinations, impactSources, milestones, programs } from "./content";
import { useEffect, useLayoutEffect } from "react";
import { useScene } from "./use-scene";
import { CampusLink } from "./campus-link";
import { ModelImage } from "./model-image";
import { useRouter } from "next/navigation";

function DirectionalArrow({ slant = false, down = false, long = false }) {
  const Arrow = down
    ? ArrowDown
    : slant
      ? ArrowUpRight
      : long
        ? MoveRight
        : ArrowRight;
  return (
    <Arrow className="arrow" aria-hidden="true" size={19} strokeWidth={1.9} />
  );
}

function MapLink({
  href,
  children,
  className = "",
  down = false,
  slant = false,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  down?: boolean;
  slant?: boolean;
}) {
  return (
    <CampusLink className={"button " + className} href={href}>
      {children}
      <DirectionalArrow down={down} slant={slant} />
    </CampusLink>
  );
}

const audiences = [
  {
    name: "Students",
    action: "Browse opportunities",
    href: destinations.directory,
    photo: "researcher",
  },
  {
    name: "Program Partners",
    action: "Start a partnership",
    href: destinations.partners,
    photo: "labcoach",
  },
  {
    name: "Sponsors",
    action: "Explore sponsorship",
    href: destinations.support,
    photo: "auditorium",
  },
];

const campusStops = [
  {
    id: "school",
    name: "School",
    title: "Student chapters",
    photo: "lawn",
    action: "Explore chapters",
    href: destinations.chapters,
    extraHref: destinations.chapterApplication,
  },
  {
    id: "hospital",
    name: "Hospital",
    title: "Clinical shadowing",
    photo: "clinic",
    action: "Find shadowing",
    href: destinations.shadowing,
    extraHref: destinations.internship,
  },
  {
    id: "lab",
    name: "Lab",
    title: "Research programs",
    photo: "lab",
    action: "Discover research",
    href: destinations.research,
    extraHref: destinations.internship,
  },
  {
    id: "community",
    name: "Community",
    title: "Volunteering",
    photo: "together",
    action: "Find volunteer roles",
    href: destinations.volunteering,
    extraHref: destinations.events,
  },
];

const buildings = campusStops.map((stop, index) => ({
  ...stop,
  extra: ["Chapter form", "Internships", "Internships", "Explore events"][
    index
  ],
  copy: [
    "Meet classmates interested in healthcare. Join or start a school chapter.",
    "See what a clinician’s day looks like. Compare specialties and check who can observe.",
    "Find a research team studying questions that interest you. Check who can apply.",
    "Find service roles with hospitals and community groups that fit your schedule.",
  ][index],
}));

const legacyHashRoutes = [
  ["opportunity-showcase", "/opportunities", "Browse opportunities"],
  ["how-it-works", "/students", "How to apply"],
  ["partner-inquiry", "/partners", "Offer a program"],
  ["homepage-faq", "/faq", "Read frequently asked questions"],
];

// On a client-side Back navigation Chromium sometimes snaps to the hash
// while the old page still occupies the viewport. Keep a position on that
// history entry only. After a resize, let the section anchor win instead.
function useSceneReadingPosition() {
  useLayoutEffect(() => {
    const saved = window.history.state?.fpReading;
    let frame: number | undefined;
    if (
      saved?.hash &&
      saved.hash === location.hash &&
      saved.width === window.innerWidth &&
      Number.isFinite(saved.y)
    ) {
      frame = requestAnimationFrame(() => {
        if (location.pathname === "/" && saved.hash === location.hash)
          window.scrollTo({ top: saved.y, behavior: "instant" });
      });
    }
    function remember(event: MouseEvent) {
      if (
        event.button ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        !location.hash ||
        !(event.target instanceof Element)
      )
        return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (
        !link ||
        link.target === "_blank" ||
        link.origin !== location.origin ||
        link.pathname === "/"
      )
        return;
      const section = document.getElementById(location.hash.slice(1));
      if (!section?.closest(".exhibit")) return;
      const fpReading = {
        hash: location.hash,
        width: window.innerWidth,
        y: window.scrollY,
      };
      window.history.replaceState({ ...window.history.state, fpReading }, "");
    }
    document.addEventListener("click", remember, true);
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      document.removeEventListener("click", remember, true);
    };
  }, []);
}

function LegacyLinks() {
  useSceneReadingPosition();
  const router = useRouter();
  useEffect(() => {
    function followLegacyLink() {
      const target = legacyHashRoutes.find(
        ([id]) => location.hash === "#" + id,
      );
      if (target) router.replace(target[1]);
    }
    followLegacyLink();
    // On WebKit a fragment can be resolved before the streamed section
    // exists, or reset to zero on pageshow. Only recover an unmoved visit.
    // Leave history restoration and the reader's own scrolling alone.
    const navigation = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    const fragment = location.hash;
    let frame: number | undefined;
    const restore = () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (window.scrollY !== 0 || location.hash !== fragment) return;
        const target = document.getElementById(fragment.slice(1));
        if (target?.matches(".scene-anchor, .exhibit")) {
          target
            .closest(".exhibit")
            ?.scrollIntoView({ block: "start", behavior: "instant" });
        }
      });
    };
    if (fragment && navigation?.type !== "back_forward") {
      restore();
      window.addEventListener("pageshow", restore, { once: true });
    }
    window.addEventListener("hashchange", followLegacyLink);
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("hashchange", followLegacyLink);
    };
  }, [router]);
  return legacyHashRoutes.map(([id, href, title]) => (
    <p key={id} id={id} className="fp-legacy">
      <CampusLink href={href}>{title} →</CampusLink>
    </p>
  ));
}

function CampusJump({ children }: { children: React.ReactNode }) {
  function jump(event: React.MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.metaKey
    )
      return;
    const campus = document.getElementById("campus");
    if (!campus) return;
    event.preventDefault();
    if (location.hash !== "#campus") history.pushState(null, "", "#campus");
    document.getElementById("campus-title")?.focus({
      preventScroll: true,
    });
    campus.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <CampusLink className="campus-link" href="#campus" onClick={jump}>
      {children}
    </CampusLink>
  );
}

function Horizon() {
  return (
    <section className="horizon" aria-labelledby="welcome">
      <div className="vista">
        <picture>
          <source
            type="image/avif"
            media="(max-width: 700px)"
            srcSet="/model/compact/horizon-phone.avif"
            width={784}
            height={980}
          />
          <source
            media="(max-width: 700px)"
            width={900}
            height={1125}
            srcSet="/model/horizon-phone-sm.webp 544w, /model/horizon-phone.webp 900w"
            sizes="100vw"
          />
          <ModelImage
            alt="A sunlit path connects a school to a hospital in the mountains."
            width="1881"
            height="836"
            fetchPriority="high"
            srcSet="/model/horizon-mid.webp 1152w, /model/horizon.webp 1881w"
            src="/model/horizon.webp"
            sizes="100vw"
          />
        </picture>
        <div className="opening">
          <h1 id="welcome">
            {"From classroom "}
            <em>to clinic.</em>
          </h1>
          <p>
            Explore healthcare careers through internships, research and
            shadowing.
          </p>
          <CampusJump>
            <Compass aria-hidden="true" size={18} />
            {" Explore the campus"}
          </CampusJump>
        </div>
      </div>
      <nav aria-label="Choose your path" className="entrances wrap">
        {audiences.map((audience) => (
          <CampusLink key={audience.name} href={audience.href} className="gate">
            <picture>
              <source
                type="image/avif"
                media="(max-width: 700px)"
                srcSet={"/model/compact/" + audience.photo + "-strip.avif"}
              />
              <source
                media="(max-width: 700px)"
                srcSet={"/model/" + audience.photo + "-strip.webp"}
              />
              <ModelImage
                alt=""
                fetchPriority="low"
                className={"photo " + audience.photo}
                width={860}
                height={500}
                src={"/model/" + audience.photo + ".webp"}
                decoding="async"
              />
            </picture>
            <span className="gate-text">
              <strong>{audience.name}</strong>
              <span>{audience.action}</span>
            </span>
            <span className="gate-arrow">
              <ArrowUpRight aria-hidden="true" size={21} />
            </span>
          </CampusLink>
        ))}
      </nav>
    </section>
  );
}

const buildingIcons = [GraduationCap, Hospital, Microscope, HandHeart];

const milestoneIcons = [BookOpen, Landmark, MicVocal, Radio];

const stepNumber = (position: number) =>
  (position + 1).toString().padStart(2, "0");

function ScenePager({
  title,
  scene,
}: {
  title: string;
  scene: ReturnType<typeof useScene>;
}) {
  return (
    <div className="pager interactive">
      <span className="counter" aria-hidden="true">
        <span data-current={true}>{stepNumber(scene.index)}</span>
        {" / 04"}
      </span>
      <button
        className="round"
        onClick={() => scene.step(-1)}
        type="button"
        aria-label={"Previous " + title}
      >
        <ChevronLeft aria-hidden="true" size={20} />
      </button>
      <button
        className="round"
        onClick={() => scene.step(1)}
        type="button"
        aria-label={"Next " + title}
      >
        <ChevronRight aria-hidden="true" size={20} />
      </button>
    </div>
  );
}

function BuildingLinks({
  scene,
  list = false,
}: {
  scene: ReturnType<typeof useScene>;
  list?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={list ? "Campus locations in list view" : "Campus buildings"}
      className={list ? "building-list interactive" : "buildings"}
      data-group="grid"
      hidden={list && !scene.expanded}
    >
      {buildings.map((building, index) => {
        const Icon = buildingIcons[index];
        return (
          <CampusLink
            key={building.id}
            href={building.href}
            aria-label={
              building.name + " — " + building.title + " · " + building.action
            }
            {...scene.target(index)}
            aria-controls="destination"
            className={"building " + building.id}
          >
            <span className="label">
              <Icon size={18} aria-hidden="true" />
              <span>
                {building.name}
                {list && <small>{building.title}</small>}
              </span>
              {list && (
                <Check className="list-check" size={17} aria-hidden="true" />
              )}
            </span>
            {!list && <i aria-hidden="true" />}
          </CampusLink>
        );
      })}
    </div>
  );
}

function Pathways() {
  return (
    <svg
      className="pathways"
      viewBox="0 0 720 480"
      aria-hidden="true"
      fill="none"
    >
      <g strokeLinecap="round" strokeLinejoin="round">
        <path
          data-route="0"
          d="M316 264 C280 251 237 255 224 230 L222 221"
          pathLength={100}
        />
        <path
          data-route="1"
          d="M405 263 C448 250 485 258 505 230 L512 220"
          pathLength={100}
        />
        <path
          data-route="2"
          d="M359 294 V383 C359 406 309 412 259 412 C218 412 179 411 184 390"
          pathLength={100}
        />
        <path
          data-route="3"
          d="M359 294 V382 C360 407 420 412 460 412 C499 412 534 406 536 382 L536 367"
          pathLength={100}
        />
      </g>
      <ellipse cx="360" cy="271" rx="23" ry="7" className="fountain" />
    </svg>
  );
}

function SceneAnchors({
  prefix,
  entries,
}: {
  prefix: string;
  entries: readonly { id: string }[];
}) {
  return entries.map(({ id }) => (
    <span
      key={id}
      className="scene-anchor"
      aria-hidden
      id={prefix + "-" + id}
    />
  ));
}

function CampusMap() {
  const scene = useScene("campus", buildings);
  return (
    <section id="campus" {...scene.root} aria-labelledby="campus-title">
      <SceneAnchors prefix="campus" entries={buildings} />
      <div className="wrap">
        <div className="campus-heading">
          <div>
            <h2 id="campus-title" tabIndex={-1}>
              {"Explore the "}
              <em>campus.</em>
            </h2>
            <p className="intro interactive">
              Open a building or use the arrows to preview.
            </p>
          </div>
          <div className="map-actions">
            <div
              role="group"
              aria-label="Campus view"
              className="switcher interactive"
            >
              <button
                data-mode="map"
                type="button"
                onClick={() => scene.setExpanded(false)}
                aria-pressed={!scene.expanded}
              >
                <MapIcon size={17} aria-hidden="true" />
                Map
              </button>
              <button
                data-mode="list"
                type="button"
                onClick={() => scene.setExpanded(true)}
                aria-pressed={scene.expanded}
              >
                <List size={18} aria-hidden="true" />
                List
              </button>
            </div>
            <CampusLink className="text-link" href={destinations.directory}>
              Browse opportunities
              <DirectionalArrow />
            </CampusLink>
          </div>
        </div>
        <div className="campus-stage">
          <div className="campus-surface">
            <div className="campus-art" hidden={scene.expanded}>
              <picture>
                <source
                  type="image/avif"
                  media="(max-width: 500px)"
                  srcSet="/model/compact/campus.avif"
                />
                <source
                  media="(max-width: 500px)"
                  srcSet="/model/campus-sm.webp"
                />
                <ModelImage
                  src="/model/campus.webp"
                  fetchPriority="low"
                  sizes="(max-width: 870px) 96vw, 58vw"
                  srcSet="/model/campus-sm.webp 720w, /model/campus.webp 1380w"
                  width={1380}
                  height={920}
                  alt="Model of a school, hospital, laboratory and community center around a fountain."
                  loading="lazy"
                  decoding="async"
                />
              </picture>
              <Pathways />
              <BuildingLinks scene={scene} />
            </div>
            <BuildingLinks scene={scene} list={true} />
          </div>
          <div className="destination" id="destination">
            <ScenePager scene={scene} title="campus location" />
            <div className="stack">
              {buildings.map((building, index) => (
                <article
                  key={building.id}
                  className="entry destination-card"
                  {...scene.entry(index)}
                >
                  <div className="destination-art">
                    <ModelImage
                      src={"/model/" + building.photo + ".webp"}
                      className="photo"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width="580"
                      height="284"
                    />
                  </div>
                  <div className="destination-copy">
                    <span className="place-key">
                      <MapPin size={17} aria-hidden="true" />
                      {building.name}
                    </span>
                    <h3>{building.title}</h3>
                    <p>{building.copy}</p>
                    <div className="place-links">
                      <MapLink href={building.href} className="light">
                        {building.action}
                      </MapLink>
                      <CampusLink
                        href={building.extraHref}
                        className="text-link"
                      >
                        {building.extra}
                        <ArrowUpRight size={17} aria-hidden="true" />
                      </CampusLink>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
        <span className="sr-only" role="status" aria-atomic="true">
          {scene.status}
        </span>
      </div>
    </section>
  );
}

function ImpactMap() {
  const scene = useScene("impact", milestones);
  return (
    <section {...scene.root} id="impact" aria-labelledby="impact-title">
      <SceneAnchors prefix="impact" entries={milestones} />
      <div className="impact-lead wrap">
        <div className="impact-title">
          <h2 id="impact-title">
            {"Our "}
            <em>impact.</em>
          </h2>
          <button
            className="all-data interactive"
            type="button"
            aria-expanded={scene.expanded}
            onClick={() => scene.setExpanded(!scene.expanded)}
            aria-controls="metrics"
          >
            <List size={18} aria-hidden="true" />
            <span>All figures</span>
            <ImageIcon aria-hidden="true" size={18} />
            <span>Show mural</span>
          </button>
        </div>
        <div className="summary">
          <dl>
            {impactSources.map((metric) => (
              <div key={metric.label}>
                <dt>{metric.label}</dt>
                <dd>{metric.value}</dd>
              </div>
            ))}
          </dl>
          <p className="fp-period">FP team report · November 2026</p>
        </div>
      </div>
      <div className="mural fp-contours" hidden={scene.expanded}>
        <picture>
          <source
            type="image/avif"
            media="(max-width: 500px)"
            srcSet="/model/compact/contours.avif"
          />
          <source
            media="(max-width: 500px)"
            srcSet="/model/atelier/contours-sm.webp"
          />
          <ModelImage
            fetchPriority="low"
            width={1902}
            height={827}
            loading="lazy"
            decoding="async"
            sizes="100vw"
            src="/model/atelier/contours.webp"
            srcSet="/model/atelier/contours-sm.webp 860w, /model/atelier/contours.webp 1902w"
            alt="A model river garden with a green glasshouse, red arched bridge, tiered amphitheater and striped lighthouse."
          />
        </picture>
        <div className="beacon" aria-hidden="true" />
        <div className="glimmer" aria-hidden="true" />
        <div
          className="landmarks"
          role="group"
          data-group="line"
          aria-label="Explore impact by topic"
        >
          {milestones.map((milestone, index) => {
            const Icon = milestoneIcons[index];
            const qualifier =
              milestone.id === "funding" ? "Documented or approved" : "";
            const label = [
              milestone.name,
              "·",
              milestone.captionDate,
              milestone.caption,
              qualifier,
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <CampusLink
                key={milestone.id}
                className={"landmark " + milestone.id}
                href={milestone.href}
                {...scene.target(index)}
                aria-controls={"impact-" + milestone.id}
                aria-label={`${label} — ${milestone.landmark} · ${milestone.action}`}
              >
                <span className="landmark-label">
                  <span className="marker-name">
                    <Icon aria-hidden="true" size={17} />
                    {milestone.name}{" "}
                    <span aria-hidden="true" className="marker-date">
                      {"· "}
                      {milestone.captionDate}
                    </span>
                  </span>{" "}
                  <span aria-hidden="true" className="quick-figure">
                    {milestone.caption}
                    {qualifier && (
                      <>
                        {" "}
                        <small>{qualifier}</small>
                      </>
                    )}
                  </span>
                </span>
                <i aria-hidden="true" />
              </CampusLink>
            );
          })}
        </div>
      </div>
      <div id="metrics" className="wrap metric-report">
        <div className="stack">
          {milestones.map((milestone, index) => {
            const Icon = milestoneIcons[index];
            return (
              <article
                key={milestone.id}
                className="entry metric-story"
                aria-labelledby={"title-" + milestone.id}
                tabIndex={-1}
                {...scene.entry(index)}
              >
                <div className="story-id">
                  <Icon size={23} aria-hidden="true" />
                  <span>{milestone.period}</span>
                </div>
                <h3 id={"title-" + milestone.id}>{milestone.title}</h3>
                <p>
                  {milestone.message[0]}
                  {milestone.message[1] && (
                    <strong>{milestone.message[1]}</strong>
                  )}
                  {milestone.message[2]}
                </p>
                <CampusLink href={milestone.href} className="text-link">
                  {milestone.action}
                  <DirectionalArrow />
                </CampusLink>
              </article>
            );
          })}
        </div>
      </div>
      <span className="sr-only" role="status" aria-atomic="true">
        {scene.status}
      </span>
    </section>
  );
}

function ProgramGallery() {
  const scene = useScene("programs", programs);
  return (
    <section {...scene.root} id="programs" aria-labelledby="programs-title">
      <div className="wrap">
        <SceneAnchors prefix="program" entries={programs} />
        <div className="programs-heading">
          <h2 id="programs-title">
            {"Inside the "}
            <em>programs.</em>
          </h2>
          <p className="interactive">
            Open a program from the desk or choose a name below for details.
          </p>
        </div>
        <div className="spotlight">
          <div className="studio">
            <picture>
              <source
                type="image/avif"
                media="(max-width: 500px)"
                srcSet="/model/compact/studio.avif"
              />
              <source
                media="(max-width: 500px)"
                srcSet="/model/studio-sm.webp"
              />
              <ModelImage
                fetchPriority="low"
                width={1620}
                height={831}
                alt="On a sunlit desk, a microscope, stack of books, microphone and intern’s clipboard."
                loading="lazy"
                decoding="async"
                src="/model/studio.webp"
                srcSet="/model/studio-sm.webp 830w, /model/studio.webp 1620w"
                sizes="(max-width: 970px) 100vw, 56vw"
              />
            </picture>
            <div
              className="objects"
              data-group="line"
              role="group"
              aria-label="Program objects"
            >
              {programs.map((program, index) => (
                <CampusLink
                  key={program.id}
                  href={program.href}
                  className={"object " + program.id}
                  {...scene.target(index)}
                  data-key={program.id}
                  data-name={program.name}
                  aria-label={
                    program.object +
                    " — " +
                    program.title +
                    " · " +
                    program.action
                  }
                  aria-controls="program-info"
                >
                  <span aria-hidden="true">
                    <ArrowUpRight size={18} />
                  </span>
                  <b className="object-hint" aria-hidden="true">
                    {program.action}
                  </b>
                </CampusLink>
              ))}
            </div>
          </div>
          <div
            className="program-list interactive"
            role="group"
            data-group="line"
            aria-label="Select a program for details"
          >
            {programs.map((program, index) => (
              <button
                key={program.id}
                {...scene.target(index, true)}
                aria-controls="program-info"
                type="button"
              >
                <span aria-hidden="true">{stepNumber(index)}</span>
                {program.name}
              </button>
            ))}
          </div>
          <div className="spot-details" id="program-info">
            <ScenePager scene={scene} title="program" />
            <div className="program-body">
              <div className="stack">
                {programs.map((program, index) => (
                  <article
                    key={program.id}
                    className="entry program-story"
                    {...scene.entry(index)}
                  >
                    <div className="program-kind">{program.kind}</div>
                    <h3>{program.title}</h3>
                    <p>{program.description}</p>
                    <MapLink href={program.href}>{program.action}</MapLink>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
        <span className="sr-only" role="status" aria-atomic="true">
          {scene.status}
        </span>
      </div>
    </section>
  );
}

export function Home() {
  return (
    <div className="fp-home">
      <Horizon />
      <CampusMap />
      <ImpactMap />
      <ProgramGallery />
      <LegacyLinks />
    </div>
  );
}
