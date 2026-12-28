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
import { readStudentEvents } from "@/lib/student/activity-pages";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { buildPageHref } from "@/lib/pagination";
import { canRegisterForEvent, formatEventLabel } from "@/lib/events/events";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

export default async function StudentEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const studentProfileId = getCompletedStudentProfile(user.studentProfile)?.id;

  const { events, pagination, upcomingCount, registeredCount } =
    await readStudentEvents(
      studentProfileId,
      (await searchParams).page,
      new Date(),
    );
  const pathname = "/dashboard/student/events";
  const redirectTo = buildPageHref({
    pathname,
    page: pagination.page,
    searchParams: {},
  });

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
              value={pagination.totalCount.toString()}
            />
            <StatCard label="Upcoming" value={upcomingCount.toString()} />
            <StatCard
              label="Your events"
              helper="Registered, waitlisted or attended"
              value={registeredCount.toString()}
            />
          </StatGroup>
          <section className={styles.schedule} id="event-results">
            {events.map((event) => {
              const registration =
                event.registrationId && event.registrationStatus
                  ? {
                      id: event.registrationId,
                      status: event.registrationStatus,
                    }
                  : undefined;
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
                      redirectTo={redirectTo}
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
                        ? `${event.occupied}/${event.capacity} seats taken`
                        : "Unlimited"
                    }
                  />
                </StudentEvent>
              );
            })}
          </section>
          <PaginationControls
            page={pagination.page}
            totalCount={pagination.totalCount}
            totalPages={pagination.totalPages}
            pathname={pathname}
            label="Event pages"
            anchor="event-results"
            searchParams={{}}
          />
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
