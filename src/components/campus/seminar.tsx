import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { siteConfig, seminar } from "@/lib/site-config";
import { JsonLd } from "@/components/marketing/json-ld";
import { CampusLink } from "./campus-link";
import { Recording } from "./seminar-player";
import s from "./theater.module.css";

const videoId = new URL(siteConfig.links.seminarRecording).searchParams.get(
  "v",
);
const embedUrl = videoId
  ? `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`
  : undefined;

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
    <div className={"fp-studio " + s.theater}>
      <JsonLd data={eventDetails} />
      <div className={s.show}>
        <div className={s.frame}>
          <header>
            <CampusLink className={s.back} href="/events">
              <ArrowLeft size={17} aria-hidden /> View all events
            </CampusLink>
            <p className={s.stamp}>
              <span>{seminar.status}</span>{" "}
              <time dateTime={seminar.isoDate}>{seminar.date}</time>
            </p>
            <h1>
              Global Healthcare <em>Seminar</em>
            </h1>
            <p>{seminar.description}</p>
            <CampusLink
              className={s.text}
              href={siteConfig.links.seminarRecording}
              target="_blank"
              rel="noopener noreferrer"
            >
              Watch on YouTube <ArrowUpRight size={18} aria-hidden />
            </CampusLink>
          </header>
          {embedUrl && <Recording title={seminar.title} embed={embedUrl} />}
        </div>
      </div>
      <section className={s.facts + " " + s.frame}>
        <div className={s.row}>
          <h2>The seminar in numbers</h2>
          <p>
            Future Physicians reported these figures for this seminar on{" "}
            <time dateTime={seminar.metricsAsOf.isoDate}>
              {seminar.metricsAsOf.date}
            </time>
            . Registrations, attendance and peak viewers measure different
            things.
          </p>
        </div>
        <dl>
          {seminar.metrics.map((metric) => (
            <div key={metric.label}>
              <dt>{metric.label}</dt>
              <dd>
                <strong>{metric.value}</strong>
                <span>{metric.definition}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className={s.recognition}>
        <div className={s.frame + " " + s.row}>
          <div>
            <h2>Institutional recognition</h2>
            <p>
              Future Physicians reports that these institutions recognized the
              seminar.
            </p>
          </div>
          <ul>
            {seminar.recognition.map((institution) => (
              <li key={institution}>{institution}</li>
            ))}
          </ul>
        </div>
      </section>
      <div className={s.frame + " " + s.bridge}>
        <h2>Stay in touch</h2>
        <CampusLink className={s.text} href="/events#upcoming-events">
          Event schedule <ArrowUpRight size={17} aria-hidden />
        </CampusLink>
        <CampusLink
          className={s.text}
          href={siteConfig.links.newsletter}
          rel="noopener noreferrer"
          target="_blank"
        >
          Get the newsletter <ArrowUpRight size={17} aria-hidden />
        </CampusLink>
      </div>
    </div>
  );
}
