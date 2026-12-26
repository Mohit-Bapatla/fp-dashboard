"use client";

import { Check, ChevronLeft, ChevronRight, Plus, Save, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import styles from "./onboarding.module.css";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { saveStudentProfile } from "@/app/dashboard/student/onboarding/actions";
import {
  requiresMinimumAgeControl,
  type StudentOnboardingActionState,
} from "@/lib/student/onboarding-state";
import { cn } from "@/lib/utils";
import {
  opportunityTypeOptions,
  validateStudentProfileStep,
  type StudentProfileFieldErrors,
  type StudentProfileFormValues,
} from "@/lib/student/profile-validation";

type StudentOnboardingFormProps = {
  initialStep?: number;
  initialState: StudentOnboardingActionState;
  requiresMinimumAgeAffirmation?: boolean;
  returnTo?: string;
};

type TextFieldProps = {
  autoComplete?: string;
  errors: StudentProfileFieldErrors;
  label: string;
  name: keyof StudentProfileFormValues;
  placeholder?: string;
  required?: boolean;
  rows?: number;
  type?: string;
  values: StudentProfileFormValues;
};

type SelectFieldProps = {
  children: ReactNode;
  errors: StudentProfileFieldErrors;
  label: string;
  name: keyof StudentProfileFormValues;
  required?: boolean;
  values: StudentProfileFormValues;
};

const steps = [
  {
    title: "About you",
    description: "Tell us your name and where you study.",
  },
  {
    title: "Location",
    description: "Tell us where and how you prefer to participate.",
  },
  {
    title: "Interests",
    description: "Choose the opportunity types and specialties you want.",
  },
  {
    title: "Goals",
    description: "Add career goals and any professional links.",
  },
];

const gradeYearOptions = [
  "High school freshman",
  "High school sophomore",
  "High school junior",
  "High school senior",
  "College freshman",
  "College sophomore",
  "College junior",
  "College senior",
  "Graduate student",
  "Medical student",
  "Gap year / post-baccalaureate",
  "Other",
] as const;

function getGradeYearControlValues(value: string) {
  if (!value) {
    return {
      customValue: "",
      selectedValue: "",
    };
  }

  if (gradeYearOptions.some((option) => option === value)) {
    return {
      customValue: "",
      selectedValue: value,
    };
  }

  return {
    customValue: value,
    selectedValue: "Other",
  };
}

const specialtySuggestions = [
  "Neuroscience",
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Emergency medicine",
  "Surgery",
  "Internal medicine",
  "Public health",
  "Oncology",
  "Psychiatry",
  "Radiology",
  "Dermatology",
  "Primary care",
  "Research",
  "Machine learning in healthcare",
  "Global health",
  "Health policy",
  "Medical education",
] as const;

function splitSpecialties(value: string) {
  return value
    .split(/[\n,;]+/)
    .map(normalizeSpecialty)
    .filter(Boolean);
}

function normalizeSpecialty(value: string) {
  return value
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((word) => {
      const lower = word.toLowerCase();

      if (["in", "and", "of"].includes(lower)) {
        return lower;
      }

      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function uniqueSpecialties(values: string[]) {
  const seen = new Set<string>();
  const unique: string[] = [];

  values.forEach((value) => {
    const normalized = normalizeSpecialty(value);
    const key = normalized.toLowerCase();

    if (normalized && !seen.has(key)) {
      seen.add(key);
      unique.push(normalized);
    }
  });

  return unique;
}

function TextField({
  autoComplete,
  errors,
  label,
  name,
  placeholder,
  required,
  rows,
  type = "text",
  values,
}: TextFieldProps) {
  const error = errors[name];
  const controlId = `student-${name}`;
  const errorId = `${controlId}-error`;
  const className = cn(
    "workspace-field mt-2",
    error && "border-red-400 focus:border-red-500",
  );

  return (
    <div className="text-sm font-medium text-foreground">
      <label className="block" htmlFor={controlId}>
        {label}
        {required ? (
          <span aria-hidden className="text-primary">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {rows ? (
        <textarea
          autoComplete={autoComplete}
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          required={required}
          className={className}
          defaultValue={values[name]}
          id={controlId}
          name={name}
          placeholder={placeholder}
          rows={rows}
        />
      ) : (
        <input
          autoComplete={autoComplete}
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          required={required}
          className={className}
          defaultValue={values[name]}
          id={controlId}
          name={name}
          placeholder={placeholder}
          type={type}
        />
      )}
      {error ? (
        <span className="mt-1 block text-xs text-error" id={errorId}>
          {error}
        </span>
      ) : null}
    </div>
  );
}

function SelectField({
  children,
  errors,
  label,
  name,
  required,
  values,
}: SelectFieldProps) {
  const error = errors[name];
  const controlId = `student-${name}`;
  const errorId = `${controlId}-error`;

  return (
    <div className="text-sm font-medium text-foreground">
      <label className="block" htmlFor={controlId}>
        {label}
        {required ? (
          <span aria-hidden className="text-primary">
            {" "}
            *
          </span>
        ) : null}
      </label>
      <select
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        required={required}
        className={cn(
          "workspace-field mt-2",
          error && "border-red-400 focus:border-red-500",
        )}
        defaultValue={values[name] as string}
        id={controlId}
        name={name}
      >
        {children}
      </select>
      {error ? (
        <span className="mt-1 block text-xs text-error" id={errorId}>
          {error}
        </span>
      ) : null}
    </div>
  );
}

function SpecialtyTagInput({
  errors,
  onEdit,
  values,
}: {
  errors: StudentProfileFieldErrors;
  onEdit: () => void;
  values: StudentProfileFormValues;
}) {
  const [selected, setSelected] = useState(() =>
    uniqueSpecialties(splitSpecialties(values.interestedSpecialties)),
  );
  const [customValue, setCustomValue] = useState("");
  const [showAll, setShowAll] = useState(false);
  const error = errors.interestedSpecialties;
  const errorId = "student-interested-specialties-error";

  const customInput = useRef<HTMLInputElement>(null);
  const customEntries = splitSpecialties(customValue);
  const selectedKeys = new Set(selected.map((value) => value.toLowerCase()));
  const customSelected = selected.filter(
    (value) =>
      !specialtySuggestions.some(
        (suggestion) => suggestion.toLowerCase() === value.toLowerCase(),
      ),
  );

  const preview = [
    "Cardiology",
    "Neuroscience",
    "Pediatrics",
    "Surgery",
    "Public health",
    "Research",
  ];
  const visible = specialtySuggestions.filter(
    (suggestion) =>
      preview.includes(suggestion) ||
      selectedKeys.has(suggestion.toLowerCase()),
  );
  const hiddenCount = specialtySuggestions.length - visible.length;
  const specialties = uniqueSpecialties([...selected, ...customEntries]);

  function addCustomEntries() {
    if (!customEntries.length) return;
    setSelected((current) => uniqueSpecialties([...current, ...customEntries]));
    setCustomValue("");
    customInput.current?.focus();
  }

  function toggleSpecialty(value: string) {
    onEdit();
    setSelected((current) => {
      const matches = (specialty: string) =>
        specialty.toLowerCase() === value.toLowerCase();
      return current.some(matches)
        ? current.filter((item) => !matches(item))
        : [...current, normalizeSpecialty(value)];
    });
  }

  return (
    <fieldset
      aria-describedby={error ? errorId : "specialty-help"}
      aria-invalid={Boolean(error)}
      className="min-w-0 border-none"
    >
      <legend className="text-base font-semibold text-foreground">
        Interested specialties
        <span aria-hidden className="text-primary">
          {" "}
          *
        </span>
        <span className="sr-only"> (required)</span>
      </legend>
      <input
        name="interestedSpecialties"
        type="hidden"
        value={specialties.join(", ")}
      />
      <p
        className="text-sm leading-6 text-muted-foreground"
        id="specialty-help"
      >
        Choose one or more, or add your own.{" "}
        <strong role="status" className="text-primary">
          {specialties.length} selected
        </strong>
      </p>
      {error ? (
        <p className="mt-1 text-xs text-error" id={errorId}>
          {error}
        </p>
      ) : null}
      <div className={styles.specialties} id="specialty-options">
        {(showAll ? specialtySuggestions : visible).map((suggestion) => {
          const active = selectedKeys.has(suggestion.toLowerCase());
          return (
            <button
              aria-pressed={active}
              className={cn(
                "inline-flex min-h-11 max-w-full items-center justify-center gap-1 rounded-full border px-3 py-1.5 text-[.81rem] font-medium transition",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:border-primary hover:bg-muted",
              )}
              key={suggestion}
              onClick={() => toggleSpecialty(suggestion)}
              type="button"
            >
              <span className={styles.indicator}>
                <Check aria-hidden size={13} strokeWidth={3} />
              </span>
              {suggestion}
            </button>
          );
        })}
      </div>
      {(showAll || hiddenCount > 0) && (
        <button
          aria-controls="specialty-options"
          aria-expanded={showAll}
          className="workspace-link mt-1"
          onClick={() => setShowAll(!showAll)}
          type="button"
        >
          {showAll
            ? "Show fewer specialties"
            : "Show " + hiddenCount + " more specialties"}
        </button>
      )}
      <label
        className="mt-2 block text-sm font-medium text-foreground"
        htmlFor="student-custom-specialty"
      >
        Add a custom specialty
      </label>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <input
          ref={customInput}
          aria-describedby={
            error ? "custom-specialty-help " + errorId : "custom-specialty-help"
          }
          aria-invalid={Boolean(error)}
          className="workspace-field"
          id="student-custom-specialty"
          onChange={(event) => setCustomValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              addCustomEntries();
            }
          }}
          placeholder="Sports medicine"
          value={customValue}
        />
        <button
          className="workspace-secondary"
          disabled={!customEntries.length}
          onClick={addCustomEntries}
          type="button"
        >
          <Plus aria-hidden className="size-4" />
          Add
        </button>
      </div>
      <p
        className="mt-2 text-xs leading-5 text-muted-foreground"
        id="custom-specialty-help"
      >
        Separate specialties with commas. Press Enter to add them or save them
        with this step.
      </p>
      <div
        aria-live="polite"
        className="flex flex-wrap gap-2 empty:hidden mt-3"
      >
        {customSelected.map((specialty) => (
          <button
            aria-label={`Remove ${specialty}`}
            className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground"
            key={specialty}
            onClick={() => {
              toggleSpecialty(specialty);
              customInput.current?.focus();
            }}
            type="button"
          >
            <span className="[overflow-wrap:anywhere]">{specialty}</span>
            <X aria-hidden className="size-4 shrink-0" />
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function StudentOnboardingForm({
  initialStep = 0,
  initialState,
  requiresMinimumAgeAffirmation = false,
  returnTo = "/dashboard/student",
}: StudentOnboardingFormProps) {
  const [state, formAction, isPending] = useActionState(
    saveStudentProfile,
    initialState,
  );
  const [step, setStep] = useState(initialStep);
  const [validationErrors, setValidationErrors] =
    useState<StudentProfileFieldErrors | null>(null);
  const [validationAttempt, setValidationAttempt] = useState(0);
  const fieldErrors = validationErrors ?? state.fieldErrors;

  function clearValidationError(name: keyof StudentProfileFieldErrors) {
    if (!validationErrors) return;
    const remaining = { ...validationErrors };
    delete remaining[name];
    if (name === "gradeYear") delete remaining.gradeYearCustom;
    setValidationErrors(Object.keys(remaining).length ? remaining : null);
  }
  const formError = validationErrors
    ? "Check the highlighted fields before continuing."
    : state.formError;

  const initialGradeYear = getGradeYearControlValues(state.values.gradeYear);
  const [selectedGradeYear, setSelectedGradeYear] = useState(
    initialGradeYear.selectedValue,
  );
  const [customGradeYear, setCustomGradeYear] = useState(
    initialState.values.gradeYearCustom || initialGradeYear.customValue,
  );
  const handledSaveSequence = useRef(initialState.saveSequence);
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const optionalInterests = useRef<HTMLDetailsElement>(null);
  const optionalError =
    fieldErrors.languages ||
    fieldErrors.certifications ||
    fieldErrors.preferredSeasons ||
    fieldErrors.feePreference ||
    fieldErrors.paidOnlyPreference;
  useEffect(() => {
    if (optionalError && optionalInterests.current)
      optionalInterests.current.open = true;
  }, [optionalError, validationAttempt]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const lastStep = useRef(initialStep);
  useEffect(() => {
    if (step === lastStep.current) return;
    lastStep.current = step;
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: "start" });
  }, [step]);
  const isSaving = isPending;
  const hasErrors = Boolean(
    formError || Object.values(fieldErrors).some(Boolean),
  );

  useEffect(() => {
    errorSummaryRef.current?.focus();
  }, [state, validationAttempt]);

  useEffect(() => {
    if (
      state.saveStatus === "saved" &&
      state.saveSequence > handledSaveSequence.current
    ) {
      handledSaveSequence.current = state.saveSequence;
      setStep(
        state.resumeStep ??
          Math.min((state.savedStep ?? step) + 1, steps.length - 1),
      );
    }
  }, [
    state.resumeStep,
    state.savedStep,
    state.saveSequence,
    state.saveStatus,
    step,
  ]);

  return (
    <form
      action={formAction}
      className={styles.form}
      aria-busy={isSaving}
      noValidate
      onChange={(event) => {
        const target = event.target;
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLSelectElement ||
          target instanceof HTMLTextAreaElement
        ) {
          clearValidationError(
            target.id === "student-custom-specialty"
              ? "interestedSpecialties"
              : (target.name as keyof StudentProfileFieldErrors),
          );
        }
      }}
      onSubmit={(event) => {
        // All steps stay mounted to preserve edits on Back. Browser validation
        // would let an invalid, hidden URL or number block an unrelated step.
        const form = event.currentTarget;
        const number =
          step === 0
            ? form.elements.namedItem("ageYears")
            : step === 1
              ? form.elements.namedItem("maximumTravelMiles")
              : null;
        if (number instanceof HTMLInputElement && number.validity.badInput) {
          event.preventDefault();
          number.reportValidity();
          return;
        }
        const validation = validateStudentProfileStep(
          new FormData(form),
          step,
          {
            requireMinimumAgeAffirmation: requiresMinimumAgeAffirmation,
          },
        );
        if (!validation.success) {
          event.preventDefault();
          setValidationErrors(validation.errors);
          setValidationAttempt((attempt) => attempt + 1);
          return;
        }
        setValidationErrors(null);
      }}
    >
      <input name="returnTo" type="hidden" value={returnTo} />
      <input name="step" type="hidden" value={step} />
      <div className={styles.overview}>
        <ol aria-label="Form progress">
          {steps.map(({ title }, position) => (
            <li
              key={title}
              aria-current={position === step ? "step" : undefined}
              data-saved={position < step || undefined}
            >
              <span>
                {position < step ? (
                  <>
                    <Check size={16} aria-hidden />
                    <span className="sr-only">Saved</span>
                  </>
                ) : (
                  position + 1
                )}
              </span>
              {title}
            </li>
          ))}
        </ol>
        <Image
          src="/model/atelier/induction-sm.webp"
          width={500}
          height={333}
          alt=""
          unoptimized
        />
      </div>
      <div className={styles.current}>
        <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-8 outline-none">
          <span className="sr-only">
            Step {step + 1} of {steps.length}.{" "}
          </span>
          {steps[step].title}
        </h2>
        <p className="mt-1 text-sm leading-6">{steps[step].description}</p>
        <p
          aria-live="polite"
          className="mt-2 min-h-5 text-[.86rem] leading-5 font-semibold text-primary"
        >
          {isSaving
            ? "Saving this step…"
            : validationErrors
              ? "This step hasn’t been saved yet."
              : state.saveStatus === "saved"
                ? "Your previous step is saved. Continue when you’re ready."
                : state.saveStatus === "error"
                  ? "This step was not saved. Earlier saved steps remain available."
                  : "Each step saves when you continue."}
        </p>
      </div>

      {hasErrors ? (
        <div
          className="workspace-caution rounded-lg border px-5 py-3 text-sm"
          ref={errorSummaryRef}
          role="alert"
          tabIndex={-1}
        >
          <p>
            {formError ??
              "Review the highlighted fields before saving your profile."}
          </p>
          {!validationErrors && state.supportReference ? (
            <Link
              className="mt-2 inline-flex min-h-10 items-center rounded-lg border border-red-300 bg-white px-3 text-sm font-semibold text-red-800"
              href="/dashboard/support"
            >
              Contact support
            </Link>
          ) : null}
          {!validationErrors &&
          state.resumeStep != null &&
          state.resumeStep !== step ? (
            <button
              className="mt-2 min-h-11 rounded-lg border border-red-300 bg-white px-3 text-sm font-semibold text-red-800"
              onClick={() => setStep(state.resumeStep ?? step)}
              type="button"
            >
              Return to the step that needs attention
            </button>
          ) : null}
        </div>
      ) : null}

      <div className={styles.fields}>
        <section
          className={cn("grid gap-5 sm:grid-cols-2", step !== 0 && "hidden")}
        >
          <TextField
            autoComplete="given-name"
            errors={fieldErrors}
            label="First name"
            name="firstName"
            required
            values={state.values}
          />
          <TextField
            autoComplete="family-name"
            errors={fieldErrors}
            label="Last name"
            name="lastName"
            required
            values={state.values}
          />
          <TextField
            autoComplete="organization"
            errors={fieldErrors}
            label="School"
            name="school"
            placeholder="Example University"
            required
            values={state.values}
          />
          <TextField
            errors={fieldErrors}
            label="Age in years (optional)"
            name="ageYears"
            placeholder="Ages 13–100"
            type="number"
            values={state.values}
          />
          <div className="space-y-3 sm:col-span-2">
            <div className="text-sm font-medium text-foreground">
              <label className="block" htmlFor="student-grade-year">
                Grade year{" "}
                <span aria-hidden className="text-primary">
                  *
                </span>
              </label>
              <select
                aria-describedby={
                  fieldErrors.gradeYear ? "student-grade-year-error" : undefined
                }
                aria-invalid={Boolean(fieldErrors.gradeYear)}
                required
                className={cn(
                  "workspace-field mt-2",
                  fieldErrors.gradeYear &&
                    "border-red-400 focus:border-red-500",
                )}
                id="student-grade-year"
                name="gradeYear"
                onChange={(event) => setSelectedGradeYear(event.target.value)}
                value={selectedGradeYear}
              >
                <option value="">Choose grade year</option>
                {gradeYearOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {fieldErrors.gradeYear ? (
                <span
                  className="mt-1 block text-xs text-error"
                  id="student-grade-year-error"
                >
                  {fieldErrors.gradeYear}
                </span>
              ) : null}
            </div>
            {selectedGradeYear === "Other" ? (
              <div className="text-sm font-medium text-foreground">
                <label className="block" htmlFor="student-grade-year-custom">
                  Tell us your academic stage{" "}
                  <span aria-hidden className="text-primary">
                    *
                  </span>
                </label>
                <input
                  aria-describedby={
                    fieldErrors.gradeYearCustom
                      ? "student-grade-year-custom-error"
                      : undefined
                  }
                  aria-invalid={Boolean(fieldErrors.gradeYearCustom)}
                  required
                  className={cn(
                    "workspace-field mt-2",
                    fieldErrors.gradeYearCustom &&
                      "border-red-400 focus:border-red-500",
                  )}
                  value={customGradeYear}
                  onChange={(event) => setCustomGradeYear(event.target.value)}
                  id="student-grade-year-custom"
                  name="gradeYearCustom"
                  placeholder="Dual-enrollment senior"
                  type="text"
                />
                {fieldErrors.gradeYearCustom ? (
                  <span
                    className="mt-1 block text-xs text-error"
                    id="student-grade-year-custom-error"
                  >
                    {fieldErrors.gradeYearCustom}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
          {requiresMinimumAgeAffirmation ? (
            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-muted/30 p-4 text-sm leading-6 text-foreground">
                <input
                  aria-describedby={
                    fieldErrors.minimumAgeAffirmation
                      ? "minimum-age-help minimum-age-error"
                      : "minimum-age-help"
                  }
                  aria-invalid={Boolean(fieldErrors.minimumAgeAffirmation)}
                  aria-labelledby="minimum-age-label"
                  className="mt-0.5 size-5 shrink-0 accent-primary"
                  name="minimumAgeAffirmation"
                  required={requiresMinimumAgeControl(step)}
                  type="checkbox"
                />
                <span>
                  <span className="font-semibold" id="minimum-age-label">
                    I confirm that I am at least 13 years old.
                    <span aria-hidden className="text-primary">
                      {" "}
                      *
                    </span>
                  </span>
                  <span
                    className="mt-1 block text-muted-foreground"
                    id="minimum-age-help"
                  >
                    Students must be 13 or older to create a profile. A parent
                    or guardian can contact support with questions.
                  </span>
                </span>
              </label>
              {fieldErrors.minimumAgeAffirmation ? (
                <p className="mt-1 text-xs text-error" id="minimum-age-error">
                  {fieldErrors.minimumAgeAffirmation}
                </p>
              ) : null}
            </div>
          ) : null}
        </section>

        <section
          className={cn("grid gap-5 sm:grid-cols-2", step !== 1 && "hidden")}
        >
          <TextField
            autoComplete="address-level2"
            errors={fieldErrors}
            label="City"
            name="city"
            required
            values={state.values}
          />
          <TextField
            autoComplete="address-level1"
            errors={fieldErrors}
            label="State"
            name="state"
            required
            values={state.values}
          />
          <TextField
            autoComplete="country-name"
            errors={fieldErrors}
            label="Country"
            name="country"
            required
            values={state.values}
          />
          <TextField
            errors={fieldErrors}
            label="Location preference"
            name="locationPreference"
            placeholder="Chicago area or remote"
            values={state.values}
          />
          <SelectField
            errors={fieldErrors}
            label="Remote preference"
            name="remotePreference"
            values={state.values}
          >
            <option value="">No preference</option>
            <option value="In person">In person</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
          </SelectField>
          <TextField
            errors={fieldErrors}
            label="Maximum travel distance (miles)"
            name="maximumTravelMiles"
            placeholder="1–500 miles"
            type="number"
            values={state.values}
          />
          <div className="sm:col-span-2">
            <TextField
              errors={fieldErrors}
              label="Transportation notes"
              name="transportationNotes"
              placeholder="Public transit only, family ride available..."
              rows={3}
              values={state.values}
            />
          </div>
        </section>

        <section className={cn("space-y-5", step !== 2 && "hidden")}>
          <SpecialtyTagInput
            errors={fieldErrors}
            onEdit={() => clearValidationError("interestedSpecialties")}
            values={state.values}
          />

          <fieldset
            aria-describedby={
              fieldErrors.opportunityTypes
                ? "student-opportunity-types-error"
                : undefined
            }
            aria-invalid={Boolean(fieldErrors.opportunityTypes)}
          >
            <legend className="text-base font-semibold text-foreground">
              Opportunity types
              <span aria-hidden="true" className="text-primary">
                {" "}
                *
              </span>
              <span className="sr-only"> (required)</span>
            </legend>
            <div className={styles.options}>
              {opportunityTypeOptions.map((type) => (
                <label
                  className="flex min-h-11 cursor-pointer items-center rounded-lg border border-border bg-background text-sm text-foreground transition-colors has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground"
                  key={type}
                >
                  <input
                    className="size-4 shrink-0 accent-white"
                    defaultChecked={state.values.opportunityTypes.includes(
                      type,
                    )}
                    name="opportunityTypes"
                    type="checkbox"
                    value={type}
                  />
                  {type
                    .toLowerCase()
                    .split("_")
                    .map((word) => word[0].toUpperCase() + word.slice(1))
                    .join(" ")}
                </label>
              ))}
            </div>
            {fieldErrors.opportunityTypes ? (
              <span
                className="mt-2 block text-xs text-error"
                id="student-opportunity-types-error"
              >
                {fieldErrors.opportunityTypes}
              </span>
            ) : null}
          </fieldset>

          <TextField
            errors={fieldErrors}
            label="Availability"
            name="availability"
            placeholder="Weekday evenings, Saturday mornings"
            required
            rows={2}
            values={state.values}
          />
          <details
            ref={optionalInterests}
            className="workspace-disclosure border-t border-border"
          >
            <summary>Optional preferences and skills</summary>
            <p className="mb-4 text-sm text-muted-foreground">
              Languages, certifications, seasons, fees and pay
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                errors={fieldErrors}
                label="Languages"
                name="languages"
                placeholder="English, Spanish"
                rows={3}
                values={state.values}
              />
              <TextField
                errors={fieldErrors}
                label="Certifications"
                name="certifications"
                placeholder="CPR, BLS"
                rows={3}
                values={state.values}
              />
              <TextField
                errors={fieldErrors}
                label="Preferred seasons"
                name="preferredSeasons"
                placeholder="Summer, Fall"
                values={state.values}
              />
              <SelectField
                errors={fieldErrors}
                label="Program fees in recommendations"
                name="feePreference"
                values={state.values}
              >
                <option value="">Any fee or unknown cost</option>
                <option value="AVOID_FEES">Hide known fees</option>
                <option value="FREE_ONLY">Only programs marked free</option>
              </SelectField>
              <SelectField
                errors={fieldErrors}
                label="Paid opportunities only"
                name="paidOnlyPreference"
                values={state.values}
              >
                <option value="">No preference</option>
                <option value="true">Yes</option>
                <option value="false">No</option>
              </SelectField>
            </div>
          </details>
        </section>

        <section
          className={cn("grid gap-5 sm:grid-cols-2", step !== 3 && "hidden")}
        >
          <div className="sm:col-span-2">
            <TextField
              errors={fieldErrors}
              label="Career goals"
              name="careerGoals"
              placeholder="What are you hoping to explore or accomplish?"
              required
              rows={4}
              values={state.values}
            />
          </div>
          <TextField
            errors={fieldErrors}
            label="LinkedIn URL"
            name="linkedinUrl"
            placeholder="https://linkedin.com/in/..."
            type="url"
            values={state.values}
          />
          <TextField
            errors={fieldErrors}
            label="GitHub URL"
            name="githubUrl"
            placeholder="https://github.com/..."
            type="url"
            values={state.values}
          />
          <div className="sm:col-span-2">
            <TextField
              errors={fieldErrors}
              label="Portfolio URL"
              name="portfolioUrl"
              placeholder="https://..."
              type="url"
              values={state.values}
            />
          </div>
        </section>
      </div>

      <div className="flex flex-col-reverse justify-between gap-3 border-t border-border pt-5 sm:flex-row">
        {step > 0 ? (
          <button
            className="fp-button fp-button-secondary disabled:opacity-60"
            disabled={isSaving}
            onClick={() => {
              setValidationErrors(null);
              setStep((current) => Math.max(current - 1, 0));
            }}
            type="button"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            Back
          </button>
        ) : null}

        {step < steps.length - 1 ? (
          <button
            className="fp-button sm:ml-auto disabled:opacity-60"
            disabled={isSaving}
            type="submit"
          >
            {isSaving
              ? "Saving…"
              : state.saveStatus === "error"
                ? "Try saving again"
                : "Save and continue"}
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        ) : (
          <button
            className="fp-button disabled:opacity-60"
            disabled={isSaving}
            type="submit"
          >
            {isSaving ? (
              <>
                <Save aria-hidden="true" className="h-4 w-4" />
                Saving…
              </>
            ) : (
              <>
                <Check aria-hidden="true" className="h-4 w-4" />
                Save and finish
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );
}
