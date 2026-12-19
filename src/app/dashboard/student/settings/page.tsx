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
  const notificationPreference = profile
    ? await getStudentNotificationPreference(profile.id)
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
        eyebrow="Account settings"
        title="Settings"
        description="Manage your display name, planning reminders, email preferences, timezone, and weekly action summary."
      />

      <AccountSettingsForm
        email={user.email}
        firstName={user.firstName ?? ""}
        lastName={user.lastName ?? ""}
      />

      {notificationPreference ? (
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
