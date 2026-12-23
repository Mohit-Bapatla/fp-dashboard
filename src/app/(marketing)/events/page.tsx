import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CirclePlay,
} from "lucide-react";

import {
  MarketingContainer,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/marketing/page-shell";
import { createPublicMetadata } from "@/lib/public-metadata";
import { seminar, siteConfig } from "@/lib/site-config";

export const metadata = createPublicMetadata({
  description:
    "Watch the recorded Global Healthcare Seminar from September 27, 2025. New event dates are announced here and in our newsletter.",
  path: "/events",
  title: "Events and Seminar Recordings",
});

// These are the public announcements. Student registration and meeting links
// remain inside the authenticated events workspace.
export default function EventsPage() {
  return (
    <>
      <section className="border-b border-border bg-[linear-gradient(175deg,var(--brand-apricot),#fff4d9_53%,#e4eedc)]">
        <MarketingContainer className="grid items-center gap-7 py-9 md:grid-cols-[1.08fr_1fr] md:py-14 lg:gap-14">
          <div>
            <p className="fp-overline">Events on campus</p>
            <h1 className="mt-4 font-display text-[clamp(2.9rem,6vw,5.8rem)] leading-[.98] tracking-[-.052em]">
              Meet the people{" "}
              <em className="font-[490] text-primary">in medicine.</em>
            </h1>
            <p className="mt-4 max-w-[44ch] text-pretty text-lg leading-relaxed">
              Hear how students and clinicians found their paths into
              healthcare. Watch a past conversation or join us at a future
              event.
            </p>
            <Link href="#recordings" className={primaryButtonClass + " mt-6"}>
              <CirclePlay size={20} aria-hidden /> Browse recordings
            </Link>
          </div>
          <Image
            unoptimized
            priority
            width={604}
            height={463}
            alt=""
            src="/model/stage.webp"
            className="mx-auto h-auto w-[min(90%,28rem)] drop-shadow-[0_14px_10px_#55380b22] transition-transform duration-300 motion-safe:hover:-translate-y-1 md:w-full"
          />
        </MarketingContainer>
      </section>
      <section
        aria-labelledby="upcoming-events"
        className="border-b border-border"
      >
        <MarketingContainer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-7 sm:py-9">
          <div className="flex items-start gap-4">
            <CalendarDays
              className="mt-1 hidden shrink-0 text-primary sm:block"
              size={25}
              aria-hidden
            />
            <div>
              <h2
                id="upcoming-events"
                className="font-display text-[1.85rem] leading-tight tracking-tight"
              >
                Upcoming events
              </h2>
              <p className="mt-1 max-w-lg text-pretty text-muted-foreground">
                No public dates are scheduled yet. We’ll share the next
                invitation in our newsletter.
              </p>
            </div>
          </div>
          <a
            href={siteConfig.links.newsletter}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 font-bold text-primary underline decoration-primary/50 underline-offset-4 hover:decoration-primary"
          >
            Get event updates <ArrowUpRight aria-hidden size={18} />
          </a>
        </MarketingContainer>
      </section>
      <section aria-label="Recordings" id="recordings" className="bg-[#edf2e4]">
        <MarketingContainer className="py-10 sm:py-16">
          <article className="grid items-center gap-6 md:grid-cols-[.82fr_1.5fr] lg:gap-14">
            <Link
              href={`/events/${seminar.slug}`}
              className="group relative grid aspect-[2.3] place-items-center overflow-hidden rounded-[1.55rem] bg-foreground md:aspect-[1.3]"
              aria-label="View the Global Healthcare Seminar recap"
            >
              <Image
                unoptimized
                src="/model/experience/mic.webp"
                alt=""
                width={434}
                height={434}
                className="absolute h-[90%] w-auto object-contain transition-transform duration-300 motion-safe:group-hover:scale-105"
              />
              <CirclePlay
                aria-hidden
                size={40}
                className="absolute right-5 bottom-5 rounded-full bg-foreground text-[var(--brand-apricot)]"
              />
            </Link>
            <div>
              <p className="fp-overline">
                {seminar.status} &middot;{" "}
                <time dateTime={seminar.isoDate}>{seminar.date}</time>
              </p>
              <h2 className="mt-3 max-w-[21ch] font-display text-[clamp(2.25rem,4vw,3.35rem)] leading-[1.05] tracking-[-.04em]">
                {seminar.title}
              </h2>
              <p className="mt-3 max-w-[55ch] text-pretty leading-7">
                {seminar.description}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  className={primaryButtonClass}
                  href={`/events/${seminar.slug}`}
                >
                  View event recap <ArrowRight aria-hidden size={18} />
                </Link>
                <a
                  className={secondaryButtonClass}
                  href={siteConfig.links.seminarRecording}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Watch on YouTube <ArrowUpRight aria-hidden size={18} />
                </a>
              </div>
              <Link
                className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline underline-offset-4"
                href="/students"
              >
                Explore the student platform{" "}
                <ArrowRight aria-hidden size={16} />
              </Link>
            </div>
          </article>
        </MarketingContainer>
      </section>
    </>
  );
}
