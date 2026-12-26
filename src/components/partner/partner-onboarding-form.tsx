"use client";

import { useSession, useUser } from "@clerk/nextjs";
import { ArrowRight, Building2, LoaderCircle, ShieldCheck } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";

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
    <div className="text-sm font-medium text-foreground">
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
          "mt-2 min-h-11 w-full min-w-0 rounded-lg border border-[#a3b5a6] bg-background px-3 text-base text-foreground placeholder:text-muted-foreground focus:border-primary",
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

export function PartnerOnboardingForm({
  contactEmail,
  initialState,
}: PartnerOnboardingFormProps) {
  const [state, formAction, isPending] = useActionState(
    createPartnerWorkspace,
    initialState,
  );

  const [validationErrors, setValidationErrors] =
    useState<PartnerOnboardingFieldErrors | null>(null);
  const [validationAttempt, setValidationAttempt] = useState(0);
  const fieldErrors = validationErrors ?? state.fieldErrors;
  const formError = validationErrors
    ? "Review the highlighted fields before creating your workspace."
    : state.formError;
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    errorRef.current?.focus();
  }, [state, validationAttempt]);

  if (state.status === "review_requested")
    return (
      <section role="status" className="rounded-xl border bg-background p-6">
        <h2 className="font-display text-3xl">Access review requested</h2>
        <p className="my-3">
          FP will check your role with the institution before granting access.
          Your account permissions haven’t changed.
        </p>
        <a className="fp-button" href={siteConfig.mailto.support}>
          Contact support
        </a>
      </section>
    );
  if (state.status === "complete") return <PartnerSessionRefresh />;

  if (state.status === "activation_pending") {
    return (
      <div
        ref={errorRef}
        tabIndex={-1}
        role="alert"
        className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6"
      >
        <h2 className="font-display text-[1.8rem] leading-tight">
          Workspace saved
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
      action={formAction}
      aria-busy={isPending}
      noValidate
      onChange={(event) => {
        if (!validationErrors) return;
        const validation = validatePartnerOnboardingForm(
          new FormData(event.currentTarget),
        );
        setValidationErrors(validation.success ? null : validation.errors);
      }}
      onSubmit={(event) => {
        const validation = validatePartnerOnboardingForm(
          new FormData(event.currentTarget),
        );
        if (!validation.success) {
          event.preventDefault();
          setValidationErrors(validation.errors);
          setValidationAttempt((attempt) => attempt + 1);
          return;
        }
        setValidationErrors(null);
      }}
      className="rounded-2xl border border-border bg-background shadow-[var(--elevation)]"
    >
      <div className="rounded-t-2xl border-b border-border bg-muted/65 p-4 sm:p-6">
        <h2 className="flex items-center gap-3 font-display text-[1.8rem] leading-tight tracking-tight">
          <Building2 aria-hidden size={23} className="shrink-0 text-primary" />
          Organization details
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Fields marked * are required. To claim a listed organization, enter
          its exact name and your title, then request review using your verified
          work email.
        </p>
      </div>
      {formError ? (
        <div
          className="border-b border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800 sm:px-6"
          ref={errorRef}
          role="alert"
          tabIndex={-1}
        >
          {formError}
        </div>
      ) : null}

      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
        <div className="sm:col-span-2">
          <PartnerField
            autoComplete="organization"
            errors={fieldErrors}
            label="Organization name"
            name="name"
            placeholder="Example Medical Center"
            required
            values={state.values}
          />
        </div>
        <PartnerField
          autoComplete="off"
          errors={fieldErrors}
          label="Organization type (optional)"
          name="organizationType"
          placeholder="Clinic, lab or nonprofit"
          values={state.values}
        />
        <PartnerField
          autoComplete="organization-title"
          errors={fieldErrors}
          label="Your title (optional)"
          name="title"
          placeholder="Program coordinator"
          values={state.values}
        />
        <div className="sm:col-span-2">
          <PartnerField
            autoComplete="url"
            errors={fieldErrors}
            label="Organization website (optional)"
            name="website"
            placeholder="https://www.example.org"
            type="url"
            values={state.values}
          />
        </div>

        <div className="sm:col-span-2 rounded-lg border border-border bg-muted/30 p-4">
          <p className="text-sm font-medium text-foreground">Contact email</p>
          <p className="mt-1 break-all text-sm text-muted-foreground">
            {contactEmail}
          </p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            We use the verified email from your signed-in account. It is not
            editable in this form.
          </p>
        </div>

        <div className="sm:col-span-2 rounded-lg border border-border bg-[var(--brand-apricot)] p-4 text-sm leading-6 text-foreground">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck aria-hidden="true" className="size-4" />
            Before students can see a listing
          </div>
          <p className="mt-1">
            Your organization starts as unverified. Future Physicians checks
            your organization and reviews each opportunity before publishing it.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border p-4 sm:p-6">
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
              Creating workspace
            </>
          ) : (
            <>
              Create workspace
              <ArrowRight aria-hidden="true" className="size-4" />
            </>
          )}
        </button>
      </div>
      <div className="border-t p-5">
        <button
          className="fp-button fp-button-secondary"
          type="submit"
          name="requestReview"
          value="yes"
          disabled={isPending}
        >
          Request review for an existing organization
        </button>
        <p className="mt-3 text-sm">
          Your account email and title will go to the FP review team. A request
          grants no access.
        </p>
      </div>
    </form>
  );
}
