"use client";

import { Check } from "lucide-react";
import { useActionState, useState } from "react";

import {
  updateAccountDisplayName,
  type AccountSettingsActionState,
} from "@/app/dashboard/settings/actions";
import styles from "./settings.module.css";
import { useRetainedForm } from "./use-retained-form";

const initialState: AccountSettingsActionState = {
  error: null,
  success: null,
};

type AccountSettingsFormProps = {
  email: string;
  firstName: string;
  lastName: string;
};

export function AccountSettingsForm({
  email,
  firstName,
  lastName,
}: AccountSettingsFormProps) {
  const [state, action, pending] = useActionState(
    updateAccountDisplayName,
    initialState,
  );
  const formRef = useRetainedForm();
  const [edited, setEdited] = useState(false);
  return (
    <form
      className={styles.account}
      action={action}
      onChange={(event) => {
        const data = new FormData(event.currentTarget);
        setEdited(
          data.get("firstName") !== firstName ||
            data.get("lastName") !== lastName,
        );
      }}
      onSubmit={() => setEdited(false)}
      ref={formRef}
    >
      <header>
        <h2>Display name</h2>
        <p>
          This is the name you use in Future Physicians. Your sign-in details
          stay the same.
        </p>
        <p>
          Signed in as <strong>{email}</strong>
        </p>
      </header>
      <div>
        <div className={styles.names}>
          <label>
            First name
            <input
              className="workspace-field mt-2"
              defaultValue={firstName}
              name="firstName"
              autoComplete="given-name"
              required
              pattern=".*\S.*"
              title="Enter a first name."
            />
          </label>
          <label>
            Last name
            <input
              className="workspace-field mt-2"
              defaultValue={lastName}
              name="lastName"
              autoComplete="family-name"
              required
              pattern=".*\S.*"
              title="Enter a last name."
            />
          </label>
        </div>
        <div className={styles.save}>
          <button className="workspace-action" disabled={pending} type="submit">
            {pending ? "Saving…" : "Save name"}
          </button>
          {state.error && !edited && !pending && (
            <p className="text-error" role="alert">
              {state.error}
            </p>
          )}
          <p role="status">
            {pending
              ? "Saving your name…"
              : edited
                ? "Unsaved changes"
                : state.success && (
                    <>
                      <Check size={17} aria-hidden />
                      {state.success}
                    </>
                  )}
          </p>
        </div>
      </div>
    </form>
  );
}
