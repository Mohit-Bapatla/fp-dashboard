"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";

import { savePartnerOpportunity } from "@/app/dashboard/partner/opportunities/actions";
import type {
  PartnerOpportunityActionState,
  PartnerOpportunityFormValues,
} from "@/lib/partner/opportunity-validation";
import { partnerOpportunityTypeOptions } from "@/lib/partner/opportunity-validation";

type PartnerOrganizationOption = {
  id: string;
  name: string;
};

type PartnerOpportunityFormProps = {
  canEdit: boolean;
  initialValues: PartnerOpportunityFormValues;
  organizations: PartnerOrganizationOption[];
  statusLabel?: string;
};

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function inputClassName(hasError?: boolean) {
  return hasError
    ? "workspace-field mt-2 border-error"
    : "workspace-field mt-2";
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p className="mt-2 text-sm text-error" id={id}>
      {message}
    </p>
  );
}

function SubmitButton({ editing }: { editing: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button className="workspace-action" disabled={pending} type="submit">
      {pending ? "Saving…" : editing ? "Save changes" : "Save draft"}
    </button>
  );
}

type ListingProps = Omit<PartnerOpportunityFormProps, "canEdit">;

function formatDeadline(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  )
    return "";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

function PartnerOpportunityDetails({
  initialValues: values,
  organizations,
  statusLabel,
}: ListingProps) {
  const organization = organizations.find(
    ({ id }) => id === values.organizationId,
  );
  const fields = [
    ["Organization", organization?.name],
    ["Type", values.type && formatEnumLabel(values.type)],
    ["Specialty", values.specialty],
    ["Location", values.location],
    ["Format", values.remoteType],
    ["Paid status", values.paidStatus],
    ["Deadline", formatDeadline(values.deadline)],
    ["Capacity", values.capacity],
  ] as const;
  const details = [
    ["Description", values.description],
    ["Eligibility requirements", values.eligibilityRequirements],
    ["Required documents", values.requiredDocuments],
    ["Application instructions", values.applicationInstructions],
  ] as const;

  const missing = [...fields, ...details].filter(([, value]) => !value?.trim());
  const availableFields = fields.filter(([, value]) => value?.trim());
  const availableDetails = details.filter(([, value]) => value.trim());
  return (
    <section
      aria-labelledby="partner-opportunity-heading"
      className="workspace-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="workspace-title" id="partner-opportunity-heading">
          {values.title || "Not provided"}
        </h2>
        {statusLabel && (
          <span className="workspace-badge workspace-info">{statusLabel}</span>
        )}
      </div>
      {availableFields.length > 0 && (
        <dl className="my-5 grid gap-x-4 gap-y-5 rounded-xl bg-muted/60 p-4 sm:grid-cols-2 md:grid-cols-4">
          {availableFields.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-semibold text-muted-foreground">
                {label}
              </dt>
              <dd className="mt-1 text-sm leading-6 [overflow-wrap:anywhere]">
                {value?.trim() || "Not provided"}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {availableDetails.length > 0 && (
        <dl className="divide-y divide-border">
          {availableDetails.map(([label, value]) => (
            <div key={label} className="py-4 first:pt-0">
              <dt className="font-semibold">{label}</dt>
              <dd className="mt-1 max-w-[78ch] text-sm leading-6 whitespace-pre-line [overflow-wrap:anywhere]">
                {value.trim() || "Not provided"}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {missing.length > 0 && (
        <details className="my-4 border-y border-border py-3">
          <summary className="cursor-pointer text-sm font-semibold text-primary py-2">
            Details not provided ({missing.length})
          </summary>
          <dl className="grid gap-3 pt-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {missing.map(([label]) => (
              <div key={label}>
                <dt className="font-semibold">{label}</dt>
                <dd className="text-muted-foreground">Not provided</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      <Link
        className="workspace-secondary mt-2"
        href="/dashboard/partner/opportunities"
        prefetch={false}
      >
        Back to opportunities
      </Link>
    </section>
  );
}

export function PartnerOpportunityForm({
  canEdit,
  ...props
}: PartnerOpportunityFormProps) {
  return canEdit ? (
    <PartnerOpportunityEditor {...props} />
  ) : (
    <PartnerOpportunityDetails {...props} />
  );
}

function PartnerOpportunityEditor({
  initialValues,
  organizations,
  statusLabel,
}: ListingProps) {
  const initialState: PartnerOpportunityActionState = {
    fieldErrors: {},
    formError: null,
    values: initialValues,
  };
  const [state, action] = useActionState(savePartnerOpportunity, initialState);
  const values = state.values;
  const formRef = useRef<HTMLFormElement>(null);
  const formErrorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const invalidControl = formRef.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"]:not(:disabled)',
    );

    if (invalidControl) {
      invalidControl.focus();
      return;
    }

    if (state.formError) {
      formErrorRef.current?.focus();
    }
  }, [state.fieldErrors, state.formError]);

  return (
    <form action={action} className="workspace-editor" ref={formRef}>
      <input name="opportunityId" type="hidden" value={values.opportunityId} />
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="workspace-title">Opportunity details</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Fields marked * are required.
            </p>
          </div>
          {statusLabel ? (
            <span className="workspace-badge workspace-neutral">
              {statusLabel}
            </span>
          ) : null}
        </div>
        {state.formError ? (
          <p
            className="mt-4 rounded-md border border-error/40 bg-error/10 px-3 py-2 text-sm text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error focus-visible:ring-offset-2"
            ref={formErrorRef}
            role="alert"
            tabIndex={-1}
          >
            {state.formError}
          </p>
        ) : null}
      </div>

      <fieldset className="workspace-form-section">
        <legend>Program and host</legend>
        <div className="grid min-w-0 gap-5 md:grid-cols-2">
          <label className="text-sm font-medium text-foreground md:col-span-2">
            Title{" "}
            <span aria-hidden className="text-primary">
              *
            </span>
            <input
              aria-describedby={
                state.fieldErrors.title
                  ? "partner-opportunity-title-error"
                  : undefined
              }
              aria-invalid={Boolean(state.fieldErrors.title)}
              className={inputClassName(Boolean(state.fieldErrors.title))}
              defaultValue={values.title}
              id="partner-opportunity-title"
              name="title"
              placeholder="e.g. Clinical shadowing"
              required
            />
            <FieldError
              id="partner-opportunity-title-error"
              message={state.fieldErrors.title}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Organization{" "}
            <span aria-hidden className="text-primary">
              *
            </span>
            <select
              aria-describedby={
                state.fieldErrors.organizationId
                  ? "partner-opportunity-organization-error"
                  : undefined
              }
              aria-invalid={Boolean(state.fieldErrors.organizationId)}
              className={inputClassName(
                Boolean(state.fieldErrors.organizationId),
              )}
              defaultValue={values.organizationId}
              id="partner-opportunity-organization"
              name="organizationId"
              required
            >
              <option value="">Select organization</option>
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name}
                </option>
              ))}
            </select>
            <FieldError
              id="partner-opportunity-organization-error"
              message={state.fieldErrors.organizationId}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Type{" "}
            <span aria-hidden className="text-primary">
              *
            </span>
            <select
              aria-describedby={
                state.fieldErrors.type
                  ? "partner-opportunity-type-error"
                  : "partner-opportunity-type-hint"
              }
              aria-invalid={Boolean(state.fieldErrors.type)}
              className={inputClassName(Boolean(state.fieldErrors.type))}
              defaultValue={values.type}
              id="partner-opportunity-type"
              name="type"
              required
            >
              <option value="">Select type</option>
              {partnerOpportunityTypeOptions.map((type) => (
                <option key={type} value={type}>
                  {formatEnumLabel(type)}
                </option>
              ))}
            </select>
            {!state.fieldErrors.type && (
              <span
                id="partner-opportunity-type-hint"
                className="workspace-type-hint"
              >
                Choose an opportunity type.
              </span>
            )}
            <FieldError
              id="partner-opportunity-type-error"
              message={state.fieldErrors.type}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Specialty
            <input
              className={inputClassName()}
              defaultValue={values.specialty}
              name="specialty"
              placeholder="e.g. Pediatrics"
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Location
            <input
              className={inputClassName()}
              defaultValue={values.location}
              name="location"
              placeholder="e.g. Chicago, IL"
            />
          </label>
          <label className="text-sm font-medium text-foreground md:col-span-2">
            Description
            <textarea
              className={inputClassName()}
              defaultValue={values.description}
              name="description"
              placeholder="Describe the opportunity, student responsibilities, and expected outcomes."
              rows={5}
            />
          </label>
        </div>
      </fieldset>
      <fieldset className="workspace-form-section">
        <legend>Participation</legend>
        <div className="grid min-w-0 gap-5 md:grid-cols-2">
          <label className="text-sm font-medium text-foreground">
            Remote type
            <input
              className={inputClassName()}
              defaultValue={values.remoteType}
              name="remoteType"
              placeholder="e.g. Hybrid"
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Paid status
            <input
              className={inputClassName()}
              defaultValue={values.paidStatus}
              name="paidStatus"
              placeholder="e.g. Stipend"
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Deadline
            <input
              aria-describedby={
                state.fieldErrors.deadline
                  ? "partner-opportunity-deadline-error"
                  : undefined
              }
              aria-invalid={Boolean(state.fieldErrors.deadline)}
              className={inputClassName(Boolean(state.fieldErrors.deadline))}
              defaultValue={values.deadline}
              id="partner-opportunity-deadline"
              name="deadline"
              type="date"
            />
            <FieldError
              id="partner-opportunity-deadline-error"
              message={state.fieldErrors.deadline}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Capacity
            <input
              aria-describedby={
                state.fieldErrors.capacity
                  ? "partner-opportunity-capacity-error"
                  : undefined
              }
              aria-invalid={Boolean(state.fieldErrors.capacity)}
              className={inputClassName(Boolean(state.fieldErrors.capacity))}
              defaultValue={values.capacity}
              id="partner-opportunity-capacity"
              min="1"
              name="capacity"
              placeholder="Number of openings"
              type="number"
            />
            <FieldError
              id="partner-opportunity-capacity-error"
              message={state.fieldErrors.capacity}
            />
          </label>
        </div>
      </fieldset>
      <fieldset className="workspace-form-section">
        <legend>How to apply</legend>
        <div className="grid min-w-0 gap-5 md:grid-cols-2">
          <label className="text-sm font-medium text-foreground md:col-span-2">
            Eligibility requirements
            <textarea
              className={inputClassName()}
              defaultValue={values.eligibilityRequirements}
              name="eligibilityRequirements"
              placeholder="Grade level, interests, prerequisites, or scheduling requirements."
              rows={4}
            />
          </label>
          <label className="text-sm font-medium text-foreground md:col-span-2">
            Required documents
            <textarea
              className={inputClassName()}
              defaultValue={values.requiredDocuments}
              name="requiredDocuments"
              placeholder="e.g. Resume, transcript, parent consent"
              rows={3}
            />
          </label>
          <label className="text-sm font-medium text-foreground md:col-span-2">
            Application instructions
            <textarea
              className={inputClassName()}
              defaultValue={values.applicationInstructions}
              name="applicationInstructions"
              placeholder="How students should apply once this opportunity is published."
              rows={4}
            />
          </label>
        </div>
      </fieldset>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <SubmitButton editing={Boolean(values.opportunityId)} />
        <Link
          prefetch={false}
          className="workspace-secondary"
          href="/dashboard/partner/opportunities"
        >
          Back to opportunities
        </Link>
      </div>
    </form>
  );
}
