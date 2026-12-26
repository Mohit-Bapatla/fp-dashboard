import { unsubscribeStudentReminders } from "./notification-actions";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { AccountSettingsForm } from "@/components/dashboard/account-settings-form";
import { StudentNotificationPreferencesForm } from "@/components/student/student-notification-preferences-form";
import { StudentWeeklyPlanPreview } from "@/components/student/student-weekly-plan-preview";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getStudentNotificationPreference } from "@/lib/student/notification-preferences";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
import { getStudentWeeklyPlan } from "@/lib/student/weekly-plan";

export default async function StudentSettingsPage() {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(user.studentProfile);
  const notificationPreference = user.studentProfile
    ? await getStudentNotificationPreference(user.studentProfile.id)
    : null;
  const weeklyPlan =
    profile && notificationPreference
      ? await getStudentWeeklyPlan({
          studentProfileId: profile.id,
          timezone: notificationPreference.timezone,
        })
      : null;

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="Settings"
        description="Manage your display name, reminders and weekly plan."
      />

      <AccountSettingsForm
        email={user.email}
        firstName={user.firstName ?? ""}
        lastName={user.lastName ?? ""}
      />

      <section
        id="unsubscribe"
        className="max-w-[69rem] rounded-xl bg-muted px-5 py-4"
      >
        <h2 className="workspace-title">Email subscription</h2>
        {notificationPreference?.emailEnabled ? (
          <form action={unsubscribeStudentReminders}>
            <p className="my-3 text-sm">
              Stop planning emails and weekly digests. Your in-app preferences
              stay the same.
            </p>
            <SubmitAction
              className="workspace-secondary"
              pendingLabel="Unsubscribing…"
            >
              Unsubscribe from reminder emails
            </SubmitAction>
          </form>
        ) : (
          <p className="mt-2 text-sm" role="status">
            Reminder emails are off.
          </p>
        )}
      </section>
      {notificationPreference && profile ? (
        <StudentNotificationPreferencesForm values={notificationPreference} />
      ) : (
        <StudentNotificationPreferencesForm
          disabled
          values={{
            deadlineAlertsEnabled: true,
            emailEnabled: false,
            inAppEnabled: true,
            interviewReminderEnabled: true,
            openingAlertsEnabled: true,
            outcomeReminderEnabled: true,
            quietHoursEnd: "07:00",
            quietHoursStart: "22:00",
            recommendationReminderEnabled: true,
            taskReminderEnabled: true,
            timezone: "America/Chicago",
            weeklyDigestEnabled: false,
          }}
        />
      )}

      {weeklyPlan ? <StudentWeeklyPlanPreview plan={weeklyPlan} /> : null}
    </div>
  );
}
