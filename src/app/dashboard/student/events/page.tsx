import {
  StudentEventRegistration,
  EventFact,
  StudentEvent,
} from "@/components/student/student-event";
import { StudentEventTime } from "@/components/student/student-event-time";
import styles from "@/components/student/student-event.module.css";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import { CalendarDays } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";

import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { prisma } from "@/lib/db/prisma";
import { canRegisterForEvent, formatEventLabel } from "@/lib/events/events";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

export default async function StudentEventsPage() {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const studentProfileId = getCompletedStudentProfile(user.studentProfile)?.id;

  const events = await prisma.programEvent.findMany({
    where: {
      status: "PUBLISHED",
    },
    orderBy: {
      startAt: "asc",
    },
    include: {
      registrations: {
        where: {
          studentProfileId: studentProfileId ?? "__missing__",
        },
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
  const upcomingCount = events.filter(
    (event) => event.startAt > new Date(),
  ).length;
  const registeredCount = events.filter((event) =>
    event.registrations.some((registration) =>
      ["REGISTERED", "WAITLISTED", "ATTENDED"].includes(registration.status),
    ),
  ).length;

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="Program events"
        description="Find a seminar, workshop or panel and manage your registration."
      />
      {events.length > 0 ? (
        <>
          <StatGroup>
            <StatCard
              label="Published events"
              value={events.length.toString()}
            />
            <StatCard label="Upcoming" value={upcomingCount.toString()} />
            <StatCard
              label="Your events"
              helper="Registered, waitlisted or attended"
              value={registeredCount.toString()}
            />
          </StatGroup>
          <section className={styles.schedule}>
            {events.map((event) => {
              const registration = event.registrations.at(0);
              return (
                <StudentEvent
                  key={event.id}
                  id={event.id}
                  title={event.title}
                  eventType={formatEventLabel(event.eventType)}
                  description={event.description}
                  startAt={event.startAt}
                  status={
                    registration ? formatEventLabel(registration.status) : null
                  }
                  registration={
                    <StudentEventRegistration
                      startAt={event.startAt}
                      hasProfile={Boolean(studentProfileId)}
                      hasStarted={event.startAt <= new Date()}
                      eventId={event.id}
                      title={event.title}
                      canRegister={canRegisterForEvent(event)}
                      registration={registration}
                      redirectTo="/dashboard/student/events"
                    />
                  }
                >
                  <EventFact
                    label="Location"
                    value={event.location || "Not set"}
                  />
                  <EventFact
                    label="Registration deadline"
                    value={
                      <StudentEventTime value={event.registrationDeadline} />
                    }
                  />
                  <EventFact
                    label="Capacity"
                    value={
                      event.capacity
                        ? `${event._count.registrations} of ${event.capacity} seats taken`
                        : "Unlimited"
                    }
                  />
                </StudentEvent>
              );
            })}
          </section>
        </>
      ) : (
        <EmptyState
          title="No events published yet"
          description="Published events will appear here. Explore opportunities while you wait."
          action={{
            href: "/dashboard/student/opportunities",
            label: "Browse opportunities",
          }}
          icon={CalendarDays}
        />
      )}
    </div>
  );
}
