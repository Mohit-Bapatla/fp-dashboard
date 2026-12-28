"use client";

import { useSession, useUser } from "@clerk/nextjs";
import { ArrowRight, LoaderCircle, ShieldCheck } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";

import { useRetainedForm } from "@/components/dashboard/use-retained-form";
import { createPartnerWorkspace } from "@/app/(auth)/partner-onboarding/actions";
import {
  validatePartnerOnboardingForm,
  type PartnerOnboardingActionState,
  type PartnerOnboardingFieldErrors,
  type PartnerOnboardingFormValues,
} from "@/lib/partner/onboarding";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

type PartnerOnboardingFormProps = {
  contactEmail: string;
  initialState: PartnerOnboardingActionState;
};

type PartnerFieldProps = {
  autoComplete?: string;
  errors: PartnerOnboardingFieldErrors;
  label: string;
  name: keyof PartnerOnboardingFormValues;
  placeholder?: string;
  required?: boolean;
  type?: string;
  values: PartnerOnboardingFormValues;
};

function PartnerField({
  autoComplete,
  errors,
  label,
  name,
  placeholder,
  required,
  type = "text",
  values,
}: PartnerFieldProps) {
  const error = errors[name];

  return (
    <div className="text-sm font-semibold text-foreground">
      <label className="block" htmlFor={`partner-${name}`}>
        {label}
        {required ? (
          <span aria-hidden className="text-primary">
            {" "}
            *
          </span>
        ) : null}
      </label>
      <input
        aria-describedby={error ? `${name}-error` : undefined}
        aria-invalid={Boolean(error)}
        autoComplete={autoComplete}
        className={cn(
          "mt-2 min-h-11 w-full min-w-0 rounded-lg border border-[#a3b5a6] bg-background px-3 text-base font-medium text-foreground placeholder:font-normal placeholder:text-muted-foreground focus:border-primary",
          error && "border-red-400 focus:border-red-500 focus:ring-red-100",
        )}
        defaultValue={values[name]}
        id={`partner-${name}`}
        name={name}
        placeholder={placeholder}
        required={required}
        type={type}
      />
      {error ? (
        <span
          className="mt-1.5 block text-xs text-red-700"
          id={`${name}-error`}
        >
          {error}
        </span>
      ) : null}
    </div>
  );
}

function PartnerSessionRefresh() {
  const { isLoaded: sessionLoaded, session } = useSession();
  const { isLoaded: userLoaded, user } = useUser();
  const refreshStarted = useRef(false);
  const [refreshAttempt, setRefreshAttempt] = useState(0);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionLoaded || !userLoaded || refreshStarted.current) {
      return;
    }

    refreshStarted.current = true;

    async function finishOnboarding() {
      if (!session || !user) {
        throw new Error("The active Clerk session is unavailable.");
      }

      await user.reload();
      const token = await session.getToken({ skipCache: true });

      if (!token) {
        throw new Error("Clerk did not return a refreshed session token.");
      }

      window.location.replace("/dashboard/partner");
    }

    void finishOnboarding().catch(() => {
      setRefreshError(
        "Your workspace is ready. Refresh your session to open it. You don’t need to submit the form again.",
      );
    });
  }, [refreshAttempt, session, sessionLoaded, user, userLoaded]);

  return (
    <section
      aria-live="polite"
      className="rounded-xl border border-primary/25 bg-primary/[0.04] p-6 shadow-sm"
    >
      <div className="flex items-start gap-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          {refreshError ? (
            <ShieldCheck aria-hidden="true" className="size-5" />
          ) : (
            <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
          )}
        </div>
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            {refreshError ? "Refresh your session" : "Opening your workspace"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {refreshError ??
              "Your organization is pending review. We’re refreshing your session to open your partner dashboard."}
          </p>
          {refreshError ? (
            <button
              className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              onClick={() => {
                refreshStarted.current = false;
                setRefreshError(null);
                setRefreshAttempt((attempt) => attempt + 1);
              }}
              type="button"
            >
              Retry refresh
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function validateSetup(form: HTMLFormElement) {
  const fields = new FormData(form);
  const result = validatePartnerOnboardingForm(fields);
  if (fields.get("requestReview") === "yes" && !result.values.title) {
    return {
      success: false as const,
      errors: {
        ...(!result.success && result.errors),
        title: "Enter your title to request access.",
      },
    };
  }
  return result;
}

export function PartnerOnboardingForm({
  contactEmail,
  initialState,
}: PartnerOnboardingFormProps) {
  const [state, formAction, isPending] = useActionState(
    createPartnerWorkspace,
    initialState,
  );

  const formRef = useRetainedForm();
  const [existing, setExisting] = useState(false);
  const [validationErrors, setValidationErrors] =
    useState<PartnerOnboardingFieldErrors | null>(null);
  const [validationAttempt, setValidationAttempt] = useState(0);
  const fieldErrors = validationErrors ?? state.fieldErrors;
  const formError = validationErrors
    ? "Review the highlighted fields before continuing."
    : state.formError;
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    errorRef.current?.focus();
  }, [state, validationAttempt]);

  if (state.status === "review_requested")
    return (
      <div
        data-setup-outcome
        ref={errorRef}
        role="status"
        className="rounded-xl border bg-background p-6"
        tabIndex={-1}
      >
        <h2 className="font-display text-3xl">Access review requested</h2>
        <p className="my-3">
          FP will check your role with the institution before granting access.
          Your account permissions haven’t changed. Wait for the review before
          requesting access again.
        </p>
        <a className="fp-button" href={siteConfig.mailto.support}>
          Contact support
        </a>
      </div>
    );
  if (state.status === "complete") return <PartnerSessionRefresh />;

  if (state.status === "activation_pending") {
    return (
      <div
        data-setup-outcome
        ref={errorRef}
        tabIndex={-1}
        role="alert"
        className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6"
      >
        <h2 className="font-display text-[1.8rem] leading-tight">
          Contact support to finish activation
        </h2>
        <p className="text-sm leading-6">{state.formError}</p>
        <a className="fp-button" href={siteConfig.mailto.support}>
          Contact support
          <ArrowRight aria-hidden className="size-4" />
        </a>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      aria-busy={isPending}
      noValidate
      onChange={(event) => {
        if (!validationErrors) return;
        const validation = validateSetup(event.currentTarget);
        setValidationErrors(validation.success ? null : validation.errors);
      }}
      onSubmit={(event) => {
        if (isPending) {
          event.preventDefault();
          return;
        }
        const validation = validateSetup(event.currentTarget);
        if (!validation.success) {
          event.preventDefault();
          setValidationErrors(validation.errors);
          setValidationAttempt((attempt) => attempt + 1);
          return;
        }
        setValidationErrors(null);
      }}
      className="min-w-0"
    >
      <div className="pt-6 lg:pt-0">
        <h2 className="font-display text-[clamp(1.9rem,2.75vw,2.55rem)] leading-tight tracking-tight">
          Organization details
        </h2>
        <fieldset className="mt-4 min-w-0" disabled={isPending}>
          <legend className="text-sm font-bold">
            Is your organization already listed with FP?
          </legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {[
              { value: "no", label: "New organization" },
              { value: "yes", label: "Existing organization" },
            ].map(({ value, label }) => (
              <label
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
                  existing === (value === "yes")
                    ? "border-primary bg-muted"
                    : "border-[#96a99a] bg-white",
                )}
                key={value}
              >
                <input
                  type="radio"
                  name="requestReview"
                  value={value}
                  checked={existing === (value === "yes")}
                  onChange={() => setExisting(value === "yes")}
                  className="size-4 shrink-0 accent-primary"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <p
          className="mt-3 text-sm leading-6 text-muted-foreground"
          aria-live="polite"
        >
          {existing
            ? "Use the exact organization name and your title. FP will review your affiliation before granting access. "
            : ""}
          Fields marked * are required.
        </p>
      </div>
      {formError ? (
        <div
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800 sm:px-6"
          ref={errorRef}
          role="alert"
          tabIndex={-1}
        >
          {formError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 py-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <PartnerField
            autoComplete="organization"
            errors={fieldErrors}
            label="Organization name"
            name="name"
            placeholder="e.g. Community Health Center"
            required
            values={state.values}
          />
        </div>
        <fieldset className="min-w-0" disabled={existing} hidden={existing}>
          <PartnerField
            autoComplete="off"
            errors={fieldErrors}
            label="Organization type (optional)"
            name="organizationType"
            placeholder="e.g. Clinic or lab"
            values={state.values}
          />
        </fieldset>
        <div className={existing ? "sm:col-span-2" : undefined}>
          <PartnerField
            autoComplete="organization-title"
            errors={fieldErrors}
            label={existing ? "Your title" : "Your title (optional)"}
            required={existing}
            name="title"
            placeholder="e.g. Program coordinator"
            values={state.values}
          />
        </div>
        <fieldset
          className="min-w-0 sm:col-span-2"
          disabled={existing}
          hidden={existing}
        >
          <PartnerField
            autoComplete="url"
            errors={fieldErrors}
            label="Organization website (optional)"
            name="website"
            placeholder="e.g. https://www.example.org"
            type="url"
            values={state.values}
          />
        </fieldset>

        <div className="sm:col-span-2 min-w-0 border-l-2 border-primary pl-4">
          <p className="text-sm font-semibold text-foreground">Contact email</p>
          <p className="mt-1 [overflow-wrap:anywhere] text-sm text-muted-foreground">
            {contactEmail}
          </p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            Your verified account email. You can’t edit it here.
          </p>
        </div>

        {existing ? (
          <p className="sm:col-span-2 bg-muted p-4 text-sm leading-6">
            Your account email and title will go to the FP review team.
            Requesting review does not change your access.
          </p>
        ) : (
          <div className="sm:col-span-2 bg-muted p-4 text-sm leading-6 text-foreground">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldCheck aria-hidden="true" className="size-4" />
              Before students can see a listing
            </div>
            <p className="mt-1">
              Your organization starts as unverified. Future Physicians checks
              your organization and reviews each opportunity before publishing
              it.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-5">
        <button
          className="fp-button w-full disabled:opacity-60 sm:w-auto"
          disabled={isPending}
          type="submit"
        >
          {isPending ? (
            <>
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
              {existing ? "Requesting review" : "Creating workspace"}
            </>
          ) : (
            <>
              {existing ? "Request review" : "Create workspace"}
              <ArrowRight aria-hidden="true" className="size-4" />
            </>
          )}
        </button>
        <p className="text-xs leading-5 text-muted-foreground">
          Questions? Email{" "}
          <a
            className="inline-block max-w-full font-semibold text-primary underline underline-offset-4 hover:no-underline [overflow-wrap:anywhere]"
            href={`mailto:${siteConfig.emails.partnerships}`}
          >
            {siteConfig.emails.partnerships}
          </a>
          .
        </p>
      </div>
    </form>
  );
}
