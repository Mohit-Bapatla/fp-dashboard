import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Coins,
  GraduationCap,
  MapPin,
} from "lucide-react";
import type { AppRole } from "@/lib/auth/roles";
import type {
  PublicOpportunity,
  PublicOpportunitySummary,
} from "@/lib/public/opportunities";
import {
  comparisonItem,
  ListingSave,
} from "@/components/opportunities/public-opportunity-card";
import { getOpportunityOpening } from "@/components/opportunities/opportunity-presentation";
import s from "./entries.module.css";

export function GuideEntry({
  item,
  viewerRole,
  saved,
  position,
  now,
}: {
  item: PublicOpportunity | PublicOpportunitySummary;
  viewerRole: AppRole | null;
  saved?: boolean;
  position: number;
  now: Date;
}) {
  const href = "/opportunities/" + item.id;
  const facts = comparisonItem(item, now, href);
  const opening = getOpportunityOpening(item, now);
  const synopsis = item.shortDescription || item.description;
  const titleId = "listing-title-" + item.id;
  return (
    <li>
      <article
        aria-labelledby={titleId}
        className={s.entry}
        id={"listing-" + item.id}
      >
        <div className={s.heading}>
          <p className={s.number}>
            <span aria-hidden>{String(position).padStart(2, "0")}</span>
            {facts.type}
          </p>
          <h3 id={titleId}>
            <Link href={href} prefetch={false}>
              {item.title}
              <ArrowUpRight size={18} aria-hidden />
            </Link>
          </h3>
          <p className={s.host}>{facts.host}</p>
        </div>
        <div className={s.save}>
          <ListingSave
            opportunity={item}
            viewerRole={viewerRole}
            saved={saved}
          />
        </div>
        <dl className={s.facts}>
          <div>
            <dt>
              <CalendarDays size={16} aria-hidden />
              <span className="sr-only">Application dates</span>
            </dt>
            <dd>
              {opening && <span>{opening.label} · </span>}
              {facts.deadline}
            </dd>
          </div>
          <div>
            <dt>
              <MapPin size={16} aria-hidden />
              <span className="sr-only">Location and format</span>
            </dt>
            <dd>{facts.location}</dd>
          </div>
          <div>
            <dt>
              <GraduationCap size={16} aria-hidden />
              <span className="sr-only">Education and age requirements</span>
            </dt>
            <dd>
              {facts.linkEducation ? (
                <Link
                  href={href + "#requirements"}
                  prefetch={false}
                  className="font-semibold underline underline-offset-4"
                >
                  {facts.education}
                  <span className="sr-only"> for {item.title}</span>
                </Link>
              ) : (
                facts.education
              )}
            </dd>
          </div>
          <div>
            <dt>
              <Coins size={16} aria-hidden />
              <span className="sr-only">Pay or cost</span>
            </dt>
            <dd
              className={item.paidStatus === "Fee required" ? s.fee : undefined}
            >
              {item.paidStatus || "Compensation not listed"}
            </dd>
          </div>
        </dl>
        <div className={s.actions}>
          <Link href={href + "#apply"} prefetch={false}>
            {opening ? "How to prepare" : facts.application}
            <span className="sr-only"> for {item.title}</span>
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>
        {synopsis && (
          <details className={s.more}>
            <summary>
              Overview<span className="sr-only"> of {item.title}</span>
              <ChevronDown size={15} aria-hidden />
            </summary>
            <p>{synopsis}</p>
            <Link href={href} prefetch={false}>
              View details<span className="sr-only"> for {item.title}</span>
              <ArrowUpRight size={16} aria-hidden />
            </Link>
          </details>
        )}
      </article>
    </li>
  );
}
