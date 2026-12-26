import {
  StudentEventRegistration,
  EventFact,
} from "@/components/student/student-event";
import { StudentEventTime } from "@/components/student/student-event-time";
import styles from "@/components/student/student-event.module.css";
import Link from "next/link";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/db/prisma";
import { canRegisterForEvent, formatEventLabel } from "@/lib/events/events";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

export default async function StudentEventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const studentProfileId = getCompletedStudentProfile(user.studentProfile)?.id;

  const event = await prisma.programEvent.findFirst({
    where: {
      id: eventId,
      status: "PUBLISHED",
    },
    include: {
      registrations: {
        where: studentProfileId ? { studentProfileId } : { id: { in: [] } },
        select: { id: true, status: true },
        take: 1,
      },
      _count: {
        select: {
          registrations: {
            where: {
              status: {
                in: ["REGISTERED", "ATTENDED"],
              },
            },
          },
        },
      },
    },
  });

  if (!event) {
    notFound();
  }

  const registration = event.registrations.at(0);
  const canRegister = canRegisterForEvent(event);

  return (
    <div className="space-y-5 sm:space-y-6">
      <Link
        prefetch={false}
        className="workspace-secondary"
        href="/dashboard/student/events"
      >
        Back to events
      </Link>

      <article className={styles.detail}>
        <p className="text-sm font-semibold text-[var(--brand-clay)]">
          {formatEventLabel(event.eventType)}
        </p>
        <h1 className="mt-2">{event.title}</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground">
          {event.description || "Details are coming soon."}
        </p>

        <dl>
          <EventFact
            label="Starts"
            value={<StudentEventTime value={event.startAt} />}
          />
          <EventFact
            label="Ends"
            value={<StudentEventTime value={event.endAt} />}
          />
          <EventFact label="Location" value={event.location || "Not set"} />
          <EventFact
            label="Virtual link"
            value={event.virtualLink || "Not set"}
          />
          <EventFact
            label="Registration deadline"
            value={<StudentEventTime value={event.registrationDeadline} />}
          />
          <EventFact
            label="Capacity"
            value={
              event.capacity
                ? `${event._count.registrations} of ${event.capacity} seats taken`
                : "Unlimited"
            }
          />
          <EventFact
            label="Speakers"
            value={
              event.speakerNames.length > 0
                ? event.speakerNames.join(", ")
                : "Not set"
            }
          />
          <EventFact
            label="Your status"
            value={
              registration
                ? formatEventLabel(registration.status)
                : "Not registered"
            }
          />
        </dl>

        <div className="mt-6 flex flex-wrap gap-3">
          <StudentEventRegistration
            startAt={event.startAt}
            hasProfile={Boolean(studentProfileId)}
            hasStarted={event.startAt <= new Date()}
            eventId={event.id}
            title={event.title}
            canRegister={canRegister}
            registration={registration}
            redirectTo={`/dashboard/student/events/${event.id}`}
          />
        </div>
      </article>
    </div>
  );
}
