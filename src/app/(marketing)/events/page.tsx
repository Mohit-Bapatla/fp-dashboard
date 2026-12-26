import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CirclePlay,
} from "lucide-react";
import { createPublicMetadata } from "@/lib/public-metadata";
import { seminar, siteConfig } from "@/lib/site-config";
import { ModelImage } from "@/components/campus/model-image";
import s from "@/components/campus/theater.module.css";

export const metadata = createPublicMetadata({
  description:
    "Watch the recorded Global Healthcare Seminar from September 27, 2025. New event dates are announced here and in our newsletter.",
  path: "/events",
  title: "Events and Seminar Recordings",
});

// Only published announcements belong here. Registration and meeting links
// stay in the authenticated workspace.
export default function EventsPage() {
  const recap = "/events/" + seminar.slug;
  return (
    <div className={"fp-studio " + s.theater}>
      <header className={s.bill}>
        <div className={s.frame}>
          <EmphasizedHeading as="h1" before="Events" emphasis="& recordings" />
          <section aria-labelledby="upcoming-events">
            <CalendarDays size={24} aria-hidden />
            <div>
              <h2 id="upcoming-events">Upcoming events</h2>
              <p>
                No public dates are scheduled yet. We’ll share the next
                invitation in our newsletter.
              </p>
              <a
                href={siteConfig.links.newsletter}
                target="_blank"
                rel="noopener noreferrer"
                className={s.text}
              >
                Get event updates <ArrowUpRight size={17} aria-hidden />
              </a>
            </div>
          </section>
        </div>
      </header>
      <section aria-label="Recordings" id="recordings" className={s.recordings}>
        <article className={s.frame}>
          <Link
            href={recap}
            className={s.poster}
            aria-label="View the Global Healthcare Seminar recap"
          >
            <div aria-hidden className={s.arch}>
              <svg viewBox="0 0 400 365" fill="none" aria-hidden>
                <g stroke="currentColor">
                  {[0, 9, 18].map((offset) => (
                    <path
                      key={offset}
                      d={`M${20 + offset} 358v-162a${180 - offset} ${180 - offset} 0 0 1 ${360 - 2 * offset} 0v162`}
                    />
                  ))}
                  <path d="M0 358h400 M0 364h400" />
                </g>
              </svg>
              <picture>
                <source
                  media="(max-width:600px)"
                  type="image/avif"
                  srcSet="/model/compact/mic.avif"
                />
                <ModelImage
                  width={434}
                  height={434}
                  src="/model/experience/mic.webp"
                  loading="eager"
                  fetchPriority="high"
                />
              </picture>
            </div>
          </Link>
          <div className={s.feature}>
            <p className={s.stamp}>
              <span>{seminar.status}</span>{" "}
              <time dateTime={seminar.isoDate}>{seminar.date}</time>
            </p>
            <h2>{seminar.title}</h2>
            <p>{seminar.description}</p>
            <div className={s.actions}>
              <Link className={s.play} href={recap}>
                <CirclePlay aria-hidden size={21} />
                View recap &amp; recording
              </Link>
              <a
                href={siteConfig.links.seminarRecording}
                className={s.text}
                target="_blank"
                rel="noopener noreferrer"
              >
                Watch on YouTube <ArrowUpRight aria-hidden size={18} />
              </a>
            </div>
          </div>
        </article>
      </section>
      <div className={s.frame + " " + s.bridge}>
        <h2>Keep exploring healthcare</h2>
        <Link className={s.text} href="/students">
          Explore the student platform <ArrowRight size={18} aria-hidden />
        </Link>
        <Link className={s.text} href="/programs">
          All programs <ArrowRight size={18} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
