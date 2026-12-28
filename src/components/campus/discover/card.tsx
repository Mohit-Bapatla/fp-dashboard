import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  GraduationCap,
  MapPin,
  Wallet,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { GradeLevelCode } from "@/generated/prisma/enums";
import {
  formatGradeLevelCode,
  gradeLevelCodes,
} from "@/lib/matching/grade-levels";
import { SaveHeart } from "@/components/opportunities/save-heart";
import { useDeckRequest } from "./network";
import type { DiscoverCard, DiscoverListing } from "../listing";
import { DeckDialog } from "./dialog";
import { matchLabels, methodLabels, typeName } from "./filters";
import styles from "./deck.module.css";

const calendar = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function levels(grades: GradeLevelCode[]) {
  const all = new Set(grades);
  const labels: string[] = [];
  const highSchool = gradeLevelCodes.filter(
    (grade) => grade.startsWith("HS_") && all.has(grade),
  );
  const college = gradeLevelCodes.filter((grade) =>
    grade.startsWith("COLLEGE_"),
  );
  const start = Number(highSchool[0]?.slice(3));
  const end = Number(highSchool.at(-1)?.slice(3));
  if (highSchool.length > 1 && end - start + 1 === highSchool.length) {
    labels.push(
      highSchool.length === 4 ? "High school" : `Grades ${start}–${end}`,
    );
  } else {
    labels.push(...highSchool.map(formatGradeLevelCode));
  }
  highSchool.forEach((grade) => all.delete(grade));
  if (college.every((grade) => all.has(grade))) {
    labels.push("College");
    college.forEach((grade) => all.delete(grade));
  }
  for (const grade of gradeLevelCodes) {
    if (!all.has(grade)) continue;
    labels.push(
      grade === "GAP_YEAR_POST_BACC"
        ? "Gap year or post‑bacc"
        : formatGradeLevelCode(grade),
    );
  }
  return labels.join(", ");
}

function age({ minimumAge: min, maximumAge: max }: DiscoverCard) {
  if (min !== null) return max === null ? `Age ${min}+` : `Ages ${min}–${max}`;
  return max !== null ? `Age ${max} or younger` : "";
}

function matchLabel(item: DiscoverCard) {
  if (!item.eligibility) return "Check eligibility in Details";
  return item.eligibility === "POSSIBLE_MATCH" && item.insufficientInformation
    ? "Insufficient information"
    : matchLabels[item.eligibility];
}

function facts(item: DiscoverCard) {
  const deadline =
    item.deadline !== null ? formatOfficialDeadline(item.deadline) : "";
  return [
    {
      icon: MapPin,
      label: "Location",
      value:
        [...new Set([item.location, item.remoteType])]
          .filter(Boolean)
          .join(" · ") || "Check with host",
    },
    {
      icon: GraduationCap,
      label: "Who can apply",
      value:
        [age(item), levels(item.grades)].filter(Boolean).join(" · ") ||
        "Review requirements",
    },
    {
      icon: CalendarDays,
      label: !item.accepting ? "Applications" : "Deadline",
      value:
        [
          !item.accepting && (item.opening?.label ?? "Unavailable"),
          deadline && (item.accepting ? deadline : `Due ${deadline}`),
          item.rolling && "Rolling",
        ]
          .filter(Boolean)
          .join("\n") || "Check with host",
    },
    {
      icon: Wallet,
      label: "Pay or cost",
      value: item.paidStatus || "Not listed",
    },
  ];
}

function Facts({ item }: { item: DiscoverCard }) {
  return (
    <dl className={styles.facts}>
      {facts(item).map(({ label, icon: Icon, value }) => (
        <div key={label}>
          <dt>
            <Icon aria-hidden size={16} />
            <span>{label}</span>
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function OpportunityCard({
  item,
  href,
}: {
  item: DiscoverCard;
  href?: string;
}) {
  return (
    <article className={styles.card} aria-label={item.title}>
      <div className={styles.topline}>
        <span>{typeName(item.type)}</span>
        {item.verified && (
          <span>
            <BadgeCheck size={16} aria-hidden /> FP verified
          </span>
        )}
      </div>
      <div className={styles.byline}>
        <div>
          <h2 data-long={item.title.length > 53}>
            {href ? (
              <Link
                href={href}
                prefetch={false}
                draggable={false}
                data-card-title
              >
                {item.title}
              </Link>
            ) : (
              item.title
            )}
          </h2>
          <p>{item.organization}</p>
        </div>
        <Image
          src={`/model/guide/${item.type.toLowerCase()}.webp`}
          width={196}
          height={177}
          alt=""
          draggable={false}
          unoptimized
          loading="eager"
        />
      </div>
      <p className={styles.summary}>{item.summary || item.description}</p>
      <Facts item={item} />
      <p className={styles.fit} data-match={item.eligibility}>
        <span>{matchLabel(item)}</span>
        <span>Host decides eligibility</span>
      </p>
    </article>
  );
}

export function ListingDialog({
  item,
  saved,
  confirmed,
  blocked = false,
  clearReceipt,
  toggle,
  href,
  applyHref,
  dismiss,
  pending,
  failed,
  retry,
}: {
  item: DiscoverListing;
  saved: boolean;
  confirmed?: boolean;
  blocked?: boolean;
  clearReceipt?: () => void;
  toggle: () => void;
  href: string;
  applyHref: string;
  dismiss: () => void;
  pending: boolean;
  failed: boolean;
  retry: () => void;
}) {
  return (
    <DeckDialog
      title="Opportunity details"
      dismiss={dismiss}
      notice={
        blocked ? (
          <p className={styles.notice} role="status">
            Wait for pending saves or retry earlier changes before saving more.
          </p>
        ) : (
          failed && (
            <div role="alert" className={styles.notice}>
              Couldn’t confirm the change.
              <button type="button" className={styles.link} onClick={retry}>
                Retry
              </button>
            </div>
          )
        )
      }
      actions={
        <>
          <button
            type="button"
            aria-pressed={saved}
            aria-label={`${pending ? "Updating" : saved ? "Saved" : "Save"} ${item.title}`}
            title={saved ? "Remove from Saved" : "Save opportunity"}
            aria-busy={pending}
            aria-disabled={blocked || pending}
            className={styles.secondary}
            onClick={() => {
              if (!blocked && !pending) toggle();
            }}
            onAnimationEnd={clearReceipt}
          >
            <SaveHeart
              filled={saved}
              confirmed={confirmed && !pending}
              size={19}
            />
            {pending ? "Updating…" : saved ? "Saved" : "Save"}
          </button>
          {item.external ? (
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={item.external}
              className={styles.primary}
            >
              {item.officialApplication
                ? "Apply on host site"
                : "View host site"}
              <ArrowUpRight size={17} aria-hidden />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            <Link href={applyHref} prefetch={false} className={styles.primary}>
              {!item.accepting
                ? "Prepare to apply"
                : item.applicationMethod === "FP_INTERNAL"
                  ? "Apply through FP"
                  : "Application steps"}
            </Link>
          )}
        </>
      }
    >
      <div className={styles.details}>
        <p className={styles.type}>{typeName(item.type)}</p>
        <h3>{item.title}</h3>
        <p>{item.organization}</p>
        <p>{item.description || item.summary}</p>
        <Facts item={item} />
        <h4>Eligibility</h4>
        <p>
          {item.requirements ||
            "Check the host’s current requirements before applying."}
        </p>
        <p className={styles.match}>
          <strong>{matchLabel(item)}.</strong> This check uses your profile. The
          host decides eligibility.
        </p>
        <h4>{methodLabels[item.applicationMethod]}</h4>
        {item.opening && <p>{item.opening.message}</p>}
        {item.instructions && <p>{item.instructions}</p>}
        <Link className={styles.link} href={href} prefetch={false}>
          Full listing
          <ArrowUpRight size={17} aria-hidden />
        </Link>
        {item.verified && (
          <p className={styles.finePrint}>
            FP verified
            {item.reviewedAt ? ` on ${calendar.format(item.reviewedAt)}` : ""}.
            Confirm dates with the host before applying.
          </p>
        )}
        <p role="status" className="sr-only">
          {pending ? "Updating Saved…" : saved ? "Saved" : ""}
        </p>
      </div>
    </DeckDialog>
  );
}

export function DiscoverDetails({
  viewer,
  id,
  ...props
}: Omit<Parameters<typeof ListingDialog>[0], "item"> & {
  viewer: string;
  id: string;
}) {
  const query = new URLSearchParams({ mode: "detail", card: id });
  const {
    value,
    error: requestError,
    retry,
  } = useDeckRequest<DiscoverListing>(viewer, query.toString());
  if (value?.id === id) return <ListingDialog item={value} {...props} />;
  const error = requestError ?? (value ? "retry" : undefined);
  return (
    <DeckDialog
      title="Opportunity details"
      dismiss={props.dismiss}
      actions={
        error ? (
          <button
            className={styles.secondary}
            type="button"
            onClick={
              error === "refresh" ? () => window.location.reload() : retry
            }
          >
            {error === "refresh" ? "Reload" : "Retry"}
          </button>
        ) : null
      }
    >
      <p role="status">
        {error === "refresh"
          ? "Reload to check your account."
          : error
            ? "Couldn’t load this listing. It may have closed."
            : "Loading details…"}
      </p>
    </DeckDialog>
  );
}
