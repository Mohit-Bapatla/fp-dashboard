import { ArrowRight, Check, Circle } from "lucide-react";
import Link from "next/link";

import { EligibilityBadge } from "@/components/opportunities/eligibility-badge";
import { getOpportunityOpening } from "@/components/opportunities/opportunity-presentation";
import { OpportunityRelationshipBadge } from "@/components/opportunities/opportunity-relationship-badge";
import type {
  ApplicationStatus,
  OpportunityRelationshipType,
  OpportunityVisibility,
} from "@/generated/prisma/enums";
import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import { submittedStatuses } from "@/lib/applications/submission";
import type { EligibilityCategory } from "@/lib/matching/opportunity-eligibility";
import type { Section } from "@/lib/matching/recommendations";
import type { ApplicationTaskProgress } from "@/lib/student/application-tasks";
import styles from "./home.module.css";

type Workspace = {
  id: string;
  organizationName: string;
  opportunity: {
    title: string;
    deadline: Date | null;
    visibility: OpportunityVisibility;
  };
  progress: ApplicationTaskProgress;
  nextAction: { href: string; task: { title: string } } | null;
  status: ApplicationStatus;
};

export function formatDate(value: Date | null) {
  if (!value) return "No date set";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(value);
}

export function formatStatus(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function ContinueWorkspace({
  recentWorkspace,
  taskInPlanner = false,
}: {
  recentWorkspace: Workspace;
  taskInPlanner?: boolean;
}) {
  const next = !taskInPlanner && recentWorkspace.nextAction;
  return (
    <section className={styles.continueWork}>
      <div className="min-w-0 grow">
        <p className="mb-2 text-sm font-semibold text-muted-foreground">
          Continue where you left off · {recentWorkspace.organizationName}
        </p>
        <h2 className="workspace-title">{recentWorkspace.opportunity.title}</h2>
        {recentWorkspace.opportunity.visibility === "STUDENT_PRIVATE" ? (
          <PrivateOpportunityLabels />
        ) : null}
        <progress
          className="workspace-progress mt-3"
          value={recentWorkspace.progress.percent}
          max="100"
          aria-label="Application readiness"
        />
        <p className="mt-2 text-sm">
          Preparation · {recentWorkspace.progress.percent}%
          {next
            ? " · Next up — " + next.task.title
            : recentWorkspace.progress.requiredTotal > 0 &&
                recentWorkspace.progress.completedRequired ===
                  recentWorkspace.progress.requiredTotal
              ? " · All required tasks complete"
              : ""}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {formatStatus(recentWorkspace.status)} · Deadline{" "}
          {recentWorkspace.opportunity.deadline
            ? formatOfficialDeadline(recentWorkspace.opportunity.deadline)
            : "No date set"}
        </p>
      </div>
      <div className={styles.continueActions}>
        {next && (
          <Link className="workspace-action" href={next.href} prefetch={false}>
            Open next task <ArrowRight aria-hidden size={16} />
          </Link>
        )}
        <Link
          className={next ? "workspace-link" : "workspace-action"}
          href={`/dashboard/student/applications/${recentWorkspace.id}`}
          prefetch={false}
        >
          Continue workspace
          {!next && <ArrowRight aria-hidden size={16} />}
        </Link>
      </div>
    </section>
  );
}

export function ApplicationSnapshot({
  application,
  taskAlreadyShown = false,
}: {
  application: Workspace;
  taskAlreadyShown?: boolean;
}) {
  const submitted = submittedStatuses.includes(application.status);
  const next = !taskAlreadyShown && application.nextAction;
  return (
    <article>
      <div>
        <span className="text-sm font-semibold text-primary">
          {formatStatus(application.status)}
        </span>
        <h3 className="mt-1 workspace-title">
          {application.opportunity.title}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {application.organizationName}
        </p>
        {application.opportunity.visibility === "STUDENT_PRIVATE" && (
          <PrivateOpportunityLabels />
        )}
      </div>
      <div>
        {submitted ? (
          <details className="text-sm text-muted-foreground">
            <summary className="cursor-pointer py-3 font-semibold text-primary">
              Preparation history
            </summary>
            {application.progress.percent}% of preparation tasks completed. This
            checklist is separate from your application status.
          </details>
        ) : (
          <>
            <span className="text-sm font-semibold">
              Preparation · {application.progress.percent}%
            </span>
            <progress
              className="workspace-progress mt-2"
              value={application.progress.percent}
              max="100"
              aria-label={application.opportunity.title + " progress"}
            />
          </>
        )}
        {next && (
          <p className="mt-2 text-sm text-muted-foreground">
            Next up · {next.task.title}
          </p>
        )}
      </div>
      <Link
        prefetch={false}
        className="workspace-link"
        href={`/dashboard/student/applications/${application.id}`}
      >
        Open workspace
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Link>
    </article>
  );
}

const conciseCategories: Partial<Record<Section, string>> = {
  all: "For you",
  paid: "Paid",
  free: "Free",
  remote: "Remote",
  saved: "Like my saves",
};

export function RecommendationCategories({
  section,
  recommendationSections,
}: {
  section: Section;
  recommendationSections: Record<Section, string>;
}) {
  return (
    <>
      <nav
        id="picks"
        aria-label="Recommendation categories"
        className={styles.picks}
      >
        {Object.entries(recommendationSections).map(([key, label]) => (
          <Link
            key={key}
            title={label}
            aria-current={section === key ? "page" : undefined}
            prefetch={false}
            href={"/dashboard/student?picks=" + key + "#picks"}
          >
            {conciseCategories[key as Section] ?? label}
          </Link>
        ))}
      </nav>
      <p className="mb-4 text-sm text-muted-foreground">
        {
          {
            near: "In-person or hybrid options in your state. Confirm travel distance with the host.",
            free: "Programs explicitly marked free. Travel and supplies may cost extra.",
            saved:
              "More in the same category or specialty as your recent saves.",
            new: "Published in the last seven days.",
            closing: "Deadlines in the next two weeks.",
            paid: "Opportunities offering wages or a stipend.",
            opening: "Programs marked as opening soon.",
            remote: "Opportunities available online.",
            all: "We rotate hosts and leave out applications, saved listings and dismissed suggestions.",
          }[section]
        }{" "}
        <Link className="underline" href="/dashboard/student/profile">
          Edit preferences
        </Link>
      </p>
    </>
  );
}

export function Recommendation({
  category,
  insufficientInformation,
  children,
  opportunity,
  reasons,
  now,
}: {
  category: EligibilityCategory;
  insufficientInformation?: boolean;
  children: React.ReactNode;
  opportunity: Parameters<typeof getOpportunityOpening>[0] & {
    title: string;
    organization: { name: string };
    relationshipType: OpportunityRelationshipType;
    remoteType: string | null;
    location: string | null;
    paidStatus: string | null;
  };
  reasons: string[];
  now: Date;
}) {
  return (
    <article className={styles.suggestion}>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <EligibilityBadge
            category={category}
            insufficientInformation={insufficientInformation}
          />
          <OpportunityRelationshipBadge
            relationshipType={opportunity.relationshipType}
          />
        </div>
        <p className="mt-3 text-sm font-medium text-muted-foreground">
          {opportunity.organization.name}
        </p>
        <h3 className="mt-1 workspace-title">{opportunity.title}</h3>
        <p className="mt-1 text-sm">
          {[
            opportunity.remoteType,
            opportunity.location,
            opportunity.paidStatus,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <div>
        <ul className={styles.reasons}>
          {(reasons.length > 0
            ? reasons.slice(0, 2)
            : ["An option to explore while you refine your preferences."]
          ).map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
        <p className={styles.due}>
          {getOpportunityOpening(opportunity, now)?.label ??
            (opportunity.deadline
              ? `Deadline ${formatOfficialDeadline(opportunity.deadline)}`
              : "No published deadline")}
        </p>
      </div>
      <div className={styles.suggestionActions}>{children}</div>
    </article>
  );
}

export function DashboardSection({
  actionHref,
  actionLabel,
  children,
  description,
  title,
}: {
  actionHref?: string;
  actionLabel?: string;
  children: React.ReactNode;
  description: string;
  title: string;
}) {
  return (
    <section className={styles.section}>
      <header>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        {actionHref && actionLabel && (
          <Link prefetch={false} className="workspace-link" href={actionHref}>
            {actionLabel} <ArrowRight size={16} aria-hidden />
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

export function SectionEmpty({ message }: { message: string }) {
  return <p className={styles.empty}>{message}</p>;
}

export function PrivateOpportunityLabels() {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      <span className="workspace-badge workspace-info">Private</span>
      <span className="workspace-badge workspace-flag">Not verified</span>
    </div>
  );
}

export function ReadinessCard({
  complete,
  detail,
  href,
  label,
}: {
  complete: boolean;
  detail: string;
  href: string;
  label: string;
}) {
  return (
    <Link href={href} prefetch={false} data-ready={complete || undefined}>
      {complete ? (
        <Check size={18} aria-hidden />
      ) : (
        <Circle size={17} aria-hidden />
      )}
      <div>
        <h3>{label}</h3>
        <p>
          <span className="sr-only">
            {complete ? "Ready" : "Needs attention"} ·{" "}
          </span>
          {detail}
        </p>
      </div>
      <ArrowRight aria-hidden size={17} />
    </Link>
  );
}
