import {
  updateCertificateStatus,
  upsertPartnerServiceHours,
} from "@/app/dashboard/service-hours/actions";
import { SubmitAction } from "@/components/dashboard/submit-action";
import type { CertificateStatus } from "@/generated/prisma/enums";
import {
  formatServiceHourStatus,
  type ServiceHourRecordView,
} from "@/lib/service-hours/service-hours";

type ServiceHourPanelProps = {
  applicationId: string;
  records: ServiceHourRecordView[];
  totalHours?: number;
  redirectTo: string;
} & (
  | { mode: "student"; subject?: never }
  | { mode: "admin" | "partner"; subject: string }
);

const certificateStatuses: CertificateStatus[] = [
  "NOT_REQUESTED",
  "PENDING_APPROVAL",
  "APPROVED",
  "ISSUED",
  "REVOKED",
];

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

export function ServiceHourPanel({
  applicationId,
  mode,
  records,
  totalHours: allHours,
  redirectTo,
  subject,
}: ServiceHourPanelProps) {
  const latestRecord = records.at(0) ?? null;
  const totalHours =
    allHours ?? records.reduce((sum, record) => sum + record.hours, 0);

  return (
    <section
      className={
        mode === "student"
          ? "border-t border-border pt-5"
          : "rounded-lg border border-border bg-background p-4"
      }
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        {mode === "student" ? (
          <>
            <div>
              <h3 className="text-sm font-semibold">
                Service hours and certificate
              </h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Your host records your hours here. FP shows your certificate
                status.
              </p>
            </div>
            {records.length > 0 && (
              <strong className="w-fit shrink-0 text-base tabular-nums">
                {totalHours.toLocaleString("en-US", {
                  maximumFractionDigits: 2,
                })}{" "}
                {totalHours === 1 ? "hour" : "hours"} recorded
              </strong>
            )}
          </>
        ) : (
          <>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Service hours and certificate
              </p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Students see the status and notes. Saving a status does not
                create or send a certificate.
              </p>
            </div>
            <span className="rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              {totalHours.toLocaleString("en-US", { maximumFractionDigits: 2 })}{" "}
              {totalHours === 1 ? "hour" : "hours"}
            </span>
          </>
        )}
      </div>

      {records.length > 0 ? (
        <div className="mt-4 space-y-3">
          {records.map((record) => (
            <article
              className="rounded-lg border border-border bg-muted/20 p-3"
              key={record.id}
            >
              <div className="grid gap-3 md:grid-cols-3">
                <Detail
                  label="Hours"
                  value={record.hours.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                />
                <Detail
                  label="Verification"
                  value={formatServiceHourStatus(record.verificationStatus)}
                />
                <Detail
                  label="Certificate"
                  value={formatServiceHourStatus(record.certificateStatus)}
                />
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {record.description || "No description provided."}
              </p>
              <p className="mt-2 text-xs font-medium text-muted-foreground">
                {record.verifiedAt ? (
                  <>Verified {formatDate(record.verifiedAt)}</>
                ) : (
                  "No verification date recorded."
                )}
              </p>
              {record.verificationNotes ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  Verification notes: {record.verificationNotes}
                </p>
              ) : null}
              {record.certificateNotes ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  Certificate notes: {record.certificateNotes}
                </p>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          No service hours recorded yet.
        </p>
      )}

      {mode === "partner" ? (
        <form
          action={upsertPartnerServiceHours}
          className="mt-4 grid gap-3 rounded-lg border border-border bg-muted/20 p-4"
        >
          <input name="applicationId" type="hidden" value={applicationId} />
          <input name="recordId" type="hidden" value={latestRecord?.id ?? ""} />
          <input name="redirectTo" type="hidden" value={redirectTo} />
          <div className="grid gap-3 md:grid-cols-[160px_1fr]">
            <label className="text-sm font-medium text-foreground">
              Hours
              <input
                className="workspace-field mt-2"
                defaultValue={latestRecord?.hours ?? ""}
                min="0.25"
                name="hours"
                required
                step="0.25"
                type="number"
              />
            </label>
            <label className="text-sm font-medium text-foreground">
              Description
              <input
                className="workspace-field mt-2"
                defaultValue={latestRecord?.description ?? ""}
                name="description"
              />
            </label>
          </div>
          <label className="text-sm font-medium text-foreground">
            Verification notes
            <textarea
              className="workspace-field mt-2 min-h-20"
              defaultValue={latestRecord?.verificationNotes ?? ""}
              name="verificationNotes"
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-foreground">
            <input name="verify" type="checkbox" value="1" />
            Verify these hours and request certificate review
          </label>
          <p className="text-sm leading-6 text-muted-foreground">
            {latestRecord ? "This replaces the latest entry. " : ""}
            Leaving this unchecked sets verification to pending and certificate
            status to “Not requested.”
          </p>
          <SubmitAction
            className="workspace-action w-fit"
            pendingLabel="Saving hours…"
            review={{
              heading: latestRecord
                ? "Replace the latest entry?"
                : "Record these hours?",
              subject,
              quantity: { name: "hours", label: "Hours" },
              selection: "verify",
              selectionLabel: "After saving",
              checkboxLabels: {
                checked: "Verified · Certificate pending approval",
                unchecked: "Verification pending · Certificate not requested",
              },
              explanation:
                "The student will receive a notification and can read your notes.",
              confirm: latestRecord ? "Replace entry" : "Record hours",
            }}
          >
            Review hours
          </SubmitAction>
        </form>
      ) : null}

      {mode === "admin" && latestRecord ? (
        <form
          action={updateCertificateStatus}
          className="mt-4 grid gap-3 rounded-lg border border-border bg-muted/20 p-4 lg:grid-cols-[minmax(12rem,1fr)_minmax(0,2fr)_auto] lg:items-end"
        >
          <input name="recordId" type="hidden" value={latestRecord.id} />
          <input name="redirectTo" type="hidden" value={redirectTo} />
          <label className="text-sm font-medium text-foreground">
            Certificate status
            <select
              className="workspace-field mt-2"
              defaultValue={latestRecord.certificateStatus}
              name="certificateStatus"
            >
              {certificateStatuses.map((status) => (
                <option key={status} value={status}>
                  {formatServiceHourStatus(status)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Certificate notes
            <input
              className="workspace-field mt-2"
              defaultValue={latestRecord.certificateNotes ?? ""}
              name="certificateNotes"
            />
          </label>
          <SubmitAction
            pendingLabel="Saving status…"
            review={{
              heading: "Update certificate status?",
              subject,
              selection: "certificateStatus",
              selectionLabel: "New status",
              explanation:
                "The student will receive a notification and can read your notes. This records the status only.",
              confirm: "Save status",
            }}
          >
            Review status
          </SubmitAction>
        </form>
      ) : null}
    </section>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}
