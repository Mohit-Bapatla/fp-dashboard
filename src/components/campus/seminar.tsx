"use client";

import { ArrowRight, CalendarDays, CirclePlay, Users } from "lucide-react";
import { Intro, Section, Closing, audienceMetrics } from "./shared";
import * as React from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { siteConfig, seminar } from "@/lib/site-config";
import { SubstackNewsletterLink } from "@/components/marketing/substack-newsletter-link";
import { CampusLink } from "./campus-link";
import { ModelImage } from "./model-image";
import {
  SectionHeading,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/marketing/page-shell";

function Metric({
  definition,
  label,
  value,
}: {
  definition: string;
  label: string;
  value: string;
}) {
  return (
    <article className="fp-metric">
      <p className="text-3xl font-semibold tracking-[-0.04em] text-primary">
        {value}
      </p>
      <h3 className="mt-2 text-sm font-semibold text-brand-navy">{label}</h3>
      {definition ? (
        <div className="mt-3 border-t border-border pt-3 text-xs leading-5 text-muted-foreground">
          {definition}
        </div>
      ) : null}
    </article>
  );
}

function Recording({ embed, title }: { embed: string; title: string }) {
  const interactive = useHydrated();
  const [loaded, load] = React.useState(false);
  return (
    <React.Fragment>
      <div className="fp-video">
        {loaded ? (
          <iframe
            allow="encrypted-media; picture-in-picture; web-share"
            allowFullScreen={true}
            className="size-full border-0"
            referrerPolicy="strict-origin-when-cross-origin"
            src={embed}
            title={title + " recording"}
          />
        ) : (
          <button
            type="button"
            disabled={!interactive}
            onClick={() => load(true)}
            className="fp-event-image"
          >
            <ModelImage
              src="/model/studio-sm.webp"
              alt=""
              loading="lazy"
              width={830}
              height={426}
            />
            <span>
              <CirclePlay size={40} aria-hidden="true" />
              Load the YouTube player
            </span>
          </button>
        )}
      </div>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        Loading this recording connects to YouTube’s privacy-enhanced player.
        You control playback.
      </p>
    </React.Fragment>
  );
}

const videoId = new URL(siteConfig.links.seminarRecording).searchParams.get(
  "v",
);

const embedUrl = videoId
  ? `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`
  : void 0;

const eventDetails = {
  "@context": "https://schema.org",
  "@type": "Event",
  name: seminar.title,
  description: seminar.description,
  startDate: seminar.isoDate,
  endDate: seminar.isoDate,
  url: `${siteConfig.url}/events/${seminar.slug}`,
  organizer: {
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.url,
  },
  subjectOf: {
    "@type": "VideoObject",
    name: `${seminar.title} recording`,
    contentUrl: siteConfig.links.seminarRecording,
    embedUrl,
  },
};

export function Seminar() {
  return (
    <React.Fragment>
      <script
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(eventDetails),
        }}
        type="application/ld+json"
      />
      <Intro
        actions={
          <React.Fragment>
            <CampusLink
              className={primaryButtonClass}
              href={siteConfig.links.seminarRecording}
              rel="noopener noreferrer"
              target="_blank"
            >
              Watch on YouTube
              <CirclePlay aria-hidden="true" className="size-4" />
            </CampusLink>
            <CampusLink className={secondaryButtonClass} href="/events">
              View all events
            </CampusLink>
          </React.Fragment>
        }
        description={seminar.description}
        eyebrow={seminar.status + " · " + seminar.date}
        title={
          <React.Fragment>
            {"Global Healthcare "}
            <em>Seminar</em>
          </React.Fragment>
        }
      />
      <Section>
        <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:items-start">
          <div className="rounded-3xl border border-border bg-muted/55 p-6 sm:p-8">
            <span className="inline-flex rounded-full border border-border bg-background px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-primary">
              Completed event
            </span>
            <div className="mt-6 flex items-start gap-3">
              <CalendarDays
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-primary"
              />
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Date
                </p>
                <p className="mt-1 font-semibold text-brand-navy">
                  <time dateTime={seminar.isoDate}>{seminar.date}</time>
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-start gap-3">
              <Users
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-primary"
              />
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Program focus
                </p>
                <p className="mt-1 text-sm leading-6 text-brand-navy">
                  {seminar.description}
                </p>
              </div>
            </div>
          </div>
          <div>
            {embedUrl && <Recording title={seminar.title} embed={embedUrl} />}
            <CampusLink
              className="fp-copy-link"
              href={siteConfig.links.seminarRecording}
              target="_blank"
              rel="noreferrer"
            >
              Open the recording on YouTube ↗
            </CampusLink>
          </div>
        </div>
      </Section>
      <Section tone="sage">
        <SectionHeading
          description="The figures below are event metrics reported by Future Physicians for this completed seminar. Registration, peak viewing and total watch time are separate measures."
          eyebrow="Event recap"
          title="The seminar in numbers"
        />
        <div className="fp-seminar-counts mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {audienceMetrics.map((metric) => (
            <Metric
              key={metric.label}
              definition={metric.definition}
              label={metric.label}
              value={metric.value}
            />
          ))}
        </div>
        <p className="mt-6 text-xs leading-5 text-muted-foreground">
          These event-specific figures are reported by Future Physicians as of{" "}
          <time dateTime={seminar.metricsAsOf.isoDate}>
            {seminar.metricsAsOf.date}
          </time>
          . They are not organization-wide totals.
        </p>
      </Section>
      <Section>
        <div className="mx-auto max-w-4xl">
          <SectionHeading
            description="Future Physicians reports institutional recognition connected with this seminar from the organizations listed below."
            title="Institutional recognition"
          />
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            {seminar.recognition.map((institution) => (
              <div
                key={institution}
                className="rounded-2xl border border-border bg-white p-5 shadow-sm"
              >
                <p className="text-sm font-semibold text-brand-navy">
                  {institution}
                </p>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">
                  Institutional recognition reported for this event
                </p>
              </div>
            ))}
          </div>
        </div>
      </Section>
      <Closing
        actions={
          <React.Fragment>
            <CampusLink className={secondaryButtonClass} href="/events">
              See future events
              <ArrowRight aria-hidden="true" className="size-4" />
            </CampusLink>
            <SubstackNewsletterLink />
          </React.Fragment>
        }
        description="Future event details will appear only after the schedule, audience, format, and registration route are confirmed."
        eyebrow="Keep learning"
        title="Follow the next Future Physicians program."
      />
    </React.Fragment>
  );
}
