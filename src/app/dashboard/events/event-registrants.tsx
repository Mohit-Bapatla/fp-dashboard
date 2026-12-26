import { RecordTable } from "@/components/dashboard/record-table";
import { SubmitAction } from "@/components/dashboard/submit-action";
import type { EventRegistrationStatus } from "@/generated/prisma/enums";
import { formatEventLabel } from "@/lib/events/events";

type Registration = {
  id: string;
  status: EventRegistrationStatus;
  studentProfile: {
    user: {
      email: string;
      firstName: string | null;
      lastName: string | null;
    };
  };
};

function studentName({ studentProfile: { user } }: Registration) {
  return (
    [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email
  );
}

export function EventRegistrants({
  eventTitle,
  registrations,
  redirectTo,
  updateAttendance,
}: {
  eventTitle: string;
  registrations: Registration[];
  redirectTo: string;
  updateAttendance: (formData: FormData) => Promise<void>;
}) {
  return (
    <section className="mt-5 space-y-3">
      <h3 className="text-sm font-semibold text-foreground">
        Registrants ({registrations.length})
      </h3>
      {registrations.length === 0 ? (
        <p className="text-sm text-muted-foreground">No registrations yet.</p>
      ) : (
        <RecordTable
          label={`Registrants for ${eventTitle}`}
          rows={registrations}
          columns={[
            {
              label: "Student",
              width: "37%",
              render: (registration) => {
                const name = studentName(registration);
                const email = registration.studentProfile.user.email;
                return (
                  <>
                    <strong>{name}</strong>
                    {name !== email && <p>{email}</p>}
                  </>
                );
              },
            },
            {
              label: "Status",
              width: "21%",
              render: (registration) => formatEventLabel(registration.status),
            },
            {
              label: "Attendance",
              render: (registration) => {
                const student = studentName(registration);
                const email = registration.studentProfile.user.email;
                const current = formatEventLabel(registration.status);
                return (
                  <form
                    action={updateAttendance}
                    className="flex flex-wrap gap-2"
                  >
                    <input
                      name="registrationId"
                      type="hidden"
                      value={registration.id}
                    />
                    <input name="redirectTo" type="hidden" value={redirectTo} />
                    {(["ATTENDED", "NO_SHOW"] as const).map((status) => {
                      const attended = status === "ATTENDED";
                      const label = attended ? "Attended" : "No show";
                      return (
                        <SubmitAction
                          key={status}
                          className="workspace-secondary"
                          label={`${label} for ${student} at ${eventTitle}`}
                          name="status"
                          value={status}
                          pendingLabel="Saving…"
                          review={{
                            heading: attended
                              ? "Mark as attended?"
                              : "Mark as a no show?",
                            subject: `${student}${student === email ? "" : " (" + email + ")"} · ${eventTitle}`,
                            explanation: `Current registration is ${current}. This notifies the student and sets their certificate status to ${attended ? "Pending approval" : "Not requested"}.`,
                            confirm: attended
                              ? "Mark attended"
                              : "Mark no show",
                          }}
                        >
                          {label}
                        </SubmitAction>
                      );
                    })}
                  </form>
                );
              },
            },
          ]}
        />
      )}
    </section>
  );
}
