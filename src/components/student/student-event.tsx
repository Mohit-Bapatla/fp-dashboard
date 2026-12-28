import Link from "next/link";
import { StudentEventTime } from "./student-event-time";
import type { ReactNode } from "react";
import { SubmitAction } from "@/components/dashboard/submit-action";
import {
  cancelProgramEventRegistration,
  registerForProgramEvent,
} from "@/app/dashboard/events/actions";
import type { EventRegistrationStatus } from "@/generated/prisma/enums";
import styles from "./student-event.module.css";

type Registration = { id: string; status: EventRegistrationStatus };

export function StudentEventRegistration({
  eventId,
  startAt,
  title,
  hasProfile,
  hasStarted,
  canRegister,
  registration,
  redirectTo,
}: {
  eventId: string;
  startAt?: Date;
  title: string;
  canRegister: boolean;
  hasProfile: boolean;
  hasStarted: boolean;
  registration?: Registration;
  redirectTo: string;
}) {
  if (canRegister && !hasProfile) {
    return (
      <Link
        className="workspace-action"
        prefetch={false}
        href={`/dashboard/student/onboarding?returnTo=${encodeURIComponent("/dashboard/student/events/" + eventId)}`}
      >
        Complete profile to register
      </Link>
    );
  }
  if (
    registration?.status === "REGISTERED" ||
    registration?.status === "WAITLISTED"
  ) {
    if (hasStarted)
      return (
        <span className="text-sm text-muted-foreground">Event has started</span>
      );
    return (
      <form action={cancelProgramEventRegistration}>
        <input name="registrationId" type="hidden" value={registration.id} />
        <input name="redirectTo" type="hidden" value={redirectTo} />
        <SubmitAction
          pendingLabel="Cancelling…"
          className="workspace-secondary"
          review={{
            heading: "Cancel your registration?",
            subject: title,
            explanation: (
              <>
                {startAt && (
                  <>
                    <StudentEventTime value={startAt} />
                    <br />
                  </>
                )}
                {registration.status === "WAITLISTED"
                  ? "You will leave the waitlist."
                  : "This releases your place at the event."}
              </>
            ),
            dismiss:
              registration.status === "WAITLISTED"
                ? "Stay on waitlist"
                : "Keep registration",
            confirm: "Cancel registration",
            destructive: true,
          }}
        >
          Cancel registration<span className="sr-only"> for {title}</span>
        </SubmitAction>
      </form>
    );
  }
  return (
    <form action={registerForProgramEvent}>
      <input name="eventId" type="hidden" value={eventId} />
      <input name="redirectTo" type="hidden" value={redirectTo} />
      <SubmitAction disabled={!canRegister} pendingLabel="Registering…">
        {canRegister ? "Register" : "Registration closed"}
        <span className="sr-only"> for {title}</span>
      </SubmitAction>
    </form>
  );
}

export function StudentEvent({
  id,
  title,
  eventType,
  startAt,
  description,
  status,
  children,
  registration,
}: {
  id: string;
  title: string;
  eventType: string;
  startAt: Date;
  description: string | null;
  status: string | null;
  children: ReactNode;
  registration: ReactNode;
}) {
  const href = "/dashboard/student/events/" + id;
  return (
    <article className={styles.event}>
      <div>
        <StudentEventTime value={startAt} />
        <p>{eventType}</p>
        {status && (
          <span className="workspace-badge workspace-info">{status}</span>
        )}
      </div>
      <div>
        <h2>
          <Link prefetch={false} href={href}>
            {title}
          </Link>
        </h2>
        <p>{description || "Details are coming soon."}</p>
        <dl>{children}</dl>
      </div>
      <div className={styles.actions}>
        {registration}
        <Link className="workspace-link" prefetch={false} href={href}>
          View details<span className="sr-only"> for {title}</span>
        </Link>
      </div>
    </article>
  );
}

export function EventFact({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
