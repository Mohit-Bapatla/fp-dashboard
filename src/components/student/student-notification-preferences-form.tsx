"use client";

import { useRetainedForm } from "@/components/dashboard/use-retained-form";

import { Check, LockKeyhole } from "lucide-react";
import Link from "next/link";
import styles from "@/components/dashboard/settings.module.css";
import { useActionState, useEffect, useState } from "react";

import {
  type StudentNotificationPreferenceActionState,
  updateStudentNotificationPreferences,
} from "@/app/dashboard/student/settings/notification-actions";
import {
  validateStudentNotificationPreferenceForm,
  type StudentNotificationPreferenceFieldErrors,
  type StudentNotificationPreferenceValues,
} from "@/lib/student/notification-preference-validation";

const initialState: StudentNotificationPreferenceActionState = {
  error: null,
  fieldErrors: {},
  success: null,
};

type StudentNotificationPreferencesFormProps = {
  disabled?: boolean;
  values: StudentNotificationPreferenceValues;
};

const reminderOptions = [
  {
    description: "See up to one newly published suggestion per day.",
    key: "discoveryAlertsEnabled",
    label: "New matches",
  },
  {
    description:
      "Find out when a saved listing’s dates, availability or cost changes.",
    key: "savedChangesEnabled",
    label: "Saved listing updates",
  },
  {
    description: "Programs you saved or started preparing for.",
    key: "openingAlertsEnabled",
    label: "Opening alerts",
  },
  {
    description: "Saved listings, applications and your planning targets.",
    key: "deadlineAlertsEnabled",
    label: "Deadline alerts",
  },
  {
    description: "Required application tasks that become overdue.",
    key: "taskReminderEnabled",
    label: "Task reminders",
  },
  {
    description: "Recommendation requests and approaching due dates.",
    key: "recommendationReminderEnabled",
    label: "Recommendation reminders",
  },
  {
    description: "Scheduled interview preparation reminders.",
    key: "interviewReminderEnabled",
    label: "Interview reminders",
  },
  {
    description: "Optional prompts to record an application outcome.",
    key: "outcomeReminderEnabled",
    label: "Outcome reminders",
  },
] as const;

export function StudentNotificationPreferencesForm({
  disabled = false,
  values,
}: StudentNotificationPreferencesFormProps) {
  const [state, action, pending] = useActionState(
    updateStudentNotificationPreferences,
    initialState,
  );

  const [localErrors, setLocalErrors] =
    useState<StudentNotificationPreferenceFieldErrors>({});
  const formRef = useRetainedForm();
  const [edited, setEdited] = useState(false);
  const [changed, setChanged] = useState(false);
  const errors = edited ? localErrors : state.fieldErrors;
  const showResponse = !edited && !pending;
  const unsaved = edited ? changed : Boolean(!pending && state.error);
  useEffect(() => {
    if (!unsaved) return;
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [unsaved]);
  return (
    <form
      className={styles.preferences}
      id="reminders"
      action={action}
      ref={formRef}
      onChange={(event) => {
        const valuesChanged = Array.from(event.currentTarget.elements).some(
          (control) => {
            if (
              !(control instanceof HTMLInputElement) ||
              control.type === "hidden"
            )
              return false;
            return control.type === "checkbox"
              ? control.checked !== control.defaultChecked
              : control.value !== control.defaultValue;
          },
        );
        setChanged(valuesChanged);
        setEdited(true);
        if (Object.keys(errors).length) {
          const result = validateStudentNotificationPreferenceForm(
            new FormData(event.currentTarget),
          );
          setLocalErrors(result.success ? {} : result.errors);
        }
      }}
      onSubmit={(event) => {
        const form = event.currentTarget;
        const result = validateStudentNotificationPreferenceForm(
          new FormData(form),
        );
        if (!result.success) {
          event.preventDefault();
          setEdited(true);
          setLocalErrors(result.errors);
          const firstError = Object.keys(result.errors)[0];
          requestAnimationFrame(() => {
            const field = form.querySelector<HTMLInputElement>(
              `input[name="${firstError}"]`,
            );
            if (!field) return;
            field.focus({ preventScroll: true });
            // Keep both the value and its explanation above the sticky save bar.
            const group =
              firstError === "deadlineDays"
                ? field.closest("fieldset")
                : field.closest("label");
            (group ?? field).scrollIntoView({
              block: "center",
              behavior: "instant",
            });
          });
          return;
        }
        setLocalErrors({});
        setEdited(false);
      }}
    >
      <header>
        <h2>Reminders and weekly plan</h2>
        <p>
          Choose where FP sends planning reminders. Application confirmations
          and other receipts are managed separately.{" "}
          {disabled ? null : "Save changes before leaving this page."}
        </p>
      </header>
      {disabled && (
        <p className={styles.notice} id="reminders-unavailable">
          <LockKeyhole aria-hidden size={17} className="mr-2 inline" />
          Reminder settings are locked.{" "}
          <Link
            className="underline underline-offset-4"
            href="/dashboard/student/onboarding"
            prefetch={false}
          >
            Complete your student profile
          </Link>{" "}
          to manage reminders.
        </p>
      )}
      {/* Refresh the controls when persisted values change, without remounting the save status. */}
      <div key={JSON.stringify(values)}>
        <fieldset>
          <legend>Delivery channels</legend>
          <div>
            <PreferenceCheckbox
              defaultChecked={values.inAppEnabled}
              description="Show reminders in your private FP notification inbox."
              disabled={disabled}
              label="In-app notifications"
              name="inAppEnabled"
            />
            <EmailDelivery values={values} disabled={disabled} />
          </div>
        </fieldset>
        <fieldset>
          <legend>Reminder topics</legend>
          <div>
            {reminderOptions.map((option) => (
              <PreferenceCheckbox
                defaultChecked={Boolean(values[option.key])}
                description={option.description}
                disabled={disabled}
                key={option.key}
                label={option.label}
                name={option.key}
              />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Before each deadline</legend>
          <div>
            <input name="chooseDays" type="hidden" value="yes" />
            <div className={styles.days}>
              {[30, 14, 7, 3, 1].map((day) => (
                <label key={day}>
                  <input
                    type="checkbox"
                    name="deadlineDays"
                    value={day}
                    disabled={disabled}
                    aria-invalid={!!errors.deadlineDays}
                    aria-describedby={
                      errors.deadlineDays ? "deadline-days-error" : undefined
                    }
                    defaultChecked={values.deadlineDays?.includes(day)}
                  />
                  {day === 1 ? "24 hours" : day + " days"}
                </label>
              ))}
            </div>
            <p className={styles.help}>
              Reminders run daily. For deadlines without a time, the final alert
              uses the previous calendar day.
            </p>
            {errors.deadlineDays && (
              <p
                role="alert"
                id="deadline-days-error"
                className="text-sm text-error"
              >
                {errors.deadlineDays}
              </p>
            )}
          </div>
        </fieldset>
        <fieldset>
          <legend>Timezone and quiet hours</legend>
          <div>
            <p className={styles.help}>
              Deadlines follow your local calendar day. In-app reminders can
              still appear when emails pause during quiet hours.
            </p>
            <div className={styles.hours}>
              <label>
                Timezone
                <input
                  aria-describedby={
                    errors.timezone
                      ? "timezone-help timezone-error"
                      : "timezone-help"
                  }
                  aria-invalid={Boolean(errors.timezone)}
                  className="workspace-field mt-2"
                  defaultValue={values.timezone}
                  disabled={disabled}
                  list="student-timezones"
                  name="timezone"
                  required
                />
                <datalist id="student-timezones">
                  <option value="America/Chicago" />
                  <option value="America/New_York" />
                  <option value="America/Denver" />
                  <option value="America/Los_Angeles" />
                  <option value="America/Phoenix" />
                  <option value="UTC" />
                </datalist>
                <span className={styles.help} id="timezone-help">
                  Choose a city from the suggestions or enter your time zone.
                </span>
                {errors.timezone && (
                  <span
                    role="alert"
                    className="mt-1 block text-sm text-error"
                    id="timezone-error"
                  >
                    {errors.timezone}
                  </span>
                )}
              </label>
              {(["quietHoursStart", "quietHoursEnd"] as const).map((key) => (
                <label key={key}>
                  {key === "quietHoursStart"
                    ? "Quiet hours start"
                    : "Quiet hours end"}
                  <input
                    aria-describedby={errors[key] ? key + "-error" : undefined}
                    aria-invalid={!!errors[key]}
                    className="workspace-field mt-2"
                    defaultValue={values[key]}
                    disabled={disabled}
                    name={key}
                    type="time"
                  />
                  {errors[key] && (
                    <span
                      className="mt-1 block text-sm text-error"
                      id={key + "-error"}
                    >
                      {errors[key]}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>
        </fieldset>
      </div>
      <div
        className={styles.save}
        data-active={
          unsaved ||
          pending ||
          (showResponse && Boolean(state.success)) ||
          undefined
        }
      >
        <button
          className="workspace-action"
          aria-label={pending ? "Saving reminders…" : "Save reminder settings"}
          disabled={disabled || pending}
          type="submit"
        >
          {pending ? (
            "Saving reminders…"
          ) : (
            <>
              Save<span className={styles.buttonTail}> reminder settings</span>
            </>
          )}
        </button>
        {state.error && showResponse && (
          <p role="alert" className="text-error">
            {state.error}
          </p>
        )}
        <p role="status">
          {pending
            ? "Saving your preferences…"
            : edited
              ? changed && "Unsaved changes"
              : state.success && (
                  <>
                    <Check size={17} aria-hidden />
                    {state.success}
                  </>
                )}
        </p>
      </div>
    </form>
  );
}

function EmailDelivery({
  values,
  disabled,
}: Required<StudentNotificationPreferencesFormProps>) {
  const [emailEnabled, setEmailEnabled] = useState(values.emailEnabled);
  return (
    <>
      <PreferenceCheckbox
        defaultChecked={values.emailEnabled}
        description="At most one email summary per day, including your weekly plan."
        disabled={disabled}
        label="Email reminders"
        name="emailEnabled"
        onChange={setEmailEnabled}
      />
      <PreferenceCheckbox
        name="weeklyDigestEnabled"
        label="Send my weekly FP action summary"
        description={
          disabled
            ? "Your weekly plan requires email reminders."
            : emailEnabled
              ? "Sent only when your weekly plan has an action."
              : "Turn on Email reminders above to receive your weekly plan."
        }
        defaultChecked={values.weeklyDigestEnabled}
        disabled={disabled}
      />
    </>
  );
}

function PreferenceCheckbox({
  defaultChecked,
  description,
  disabled,
  label,
  name,
  onChange,
}: {
  onChange?: (checked: boolean) => void;
  defaultChecked: boolean;
  description: string;
  disabled: boolean;
  label: string;
  name: keyof StudentNotificationPreferenceValues;
}) {
  return (
    <label className={styles.option}>
      <span>
        <strong>{label}</strong>
        <small id={name + "-help"}>{description}</small>
      </span>
      <span className={styles.switch}>
        <input
          type="checkbox"
          role="switch"
          aria-label={label}
          aria-describedby={
            name + "-help" + (disabled ? " reminders-unavailable" : "")
          }
          defaultChecked={defaultChecked}
          onChange={
            onChange ? (event) => onChange(event.target.checked) : undefined
          }
          disabled={disabled}
          name={name}
        />
        {disabled ? (
          <LockKeyhole
            aria-hidden
            size={18}
            className="text-muted-foreground"
          />
        ) : (
          <span className={styles.track} aria-hidden />
        )}
      </span>
    </label>
  );
}
