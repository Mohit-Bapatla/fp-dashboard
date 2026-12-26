"use client";

import { ArrowUpRight } from "lucide-react";
import { useActionState } from "react";

import { confirmExternalApplicationSubmission } from "@/app/dashboard/student/opportunities/[opportunityId]/apply/actions";

export function ExternalApplicationConfirmationForm({
  directoryQuery,
  officialApplicationUrl,
  opportunityId,
  studentProvided = false,
}: {
  directoryQuery: string;
  officialApplicationUrl: string;
  opportunityId: string;
  studentProvided?: boolean;
}) {
  const [error, confirm, pending] = useActionState(
    async (_previous: string | null, data: FormData) =>
      confirmExternalApplicationSubmission(data),
    null,
  );
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="fp-overline">Step 1</p>
        <h2 className="workspace-title">Apply on the host’s website</h2>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          {studentProvided
            ? "You added this link. Future Physicians hasn’t verified it. Check the address and application requirements before sharing information."
            : "Submit your application directly to the host, then come back here to update your tracker. Future Physicians cannot submit the external form for you."}
        </p>
        <a
          className="workspace-action"
          data-discover="application-click"
          href={officialApplicationUrl}
          rel="noreferrer"
          target="_blank"
        >
          {studentProvided
            ? "Open student-provided link"
            : "Open official application"}
          <ArrowUpRight size={16} aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
        <p className="text-sm font-semibold text-muted-foreground">
          {new URL(officialApplicationUrl).hostname}
        </p>
      </div>
      <form
        action={confirm}
        className="space-y-4 rounded-xl bg-[var(--fp-sage)] p-5 sm:p-7"
      >
        <input name="opportunityId" type="hidden" value={opportunityId} />
        <input name="directoryQuery" type="hidden" value={directoryQuery} />
        <p className="fp-overline">Step 2</p>
        <h2 className="workspace-title">Update your application tracker</h2>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-4 text-sm leading-6 has-checked:border-primary">
          <input
            className="mt-0.5 size-5 shrink-0 accent-primary"
            name="confirmedExternalSubmission"
            required
            type="checkbox"
          />
          <span>
            {studentProvided
              ? "I confirm that I personally submitted this application outside Future Physicians."
              : "I confirm that I personally submitted this application through the host organization’s portal."}
          </span>
        </label>
        {error ? (
          <p className="text-sm font-semibold text-error" role="alert">
            {error}
          </p>
        ) : null}
        <button disabled={pending} className="workspace-action" type="submit">
          {pending ? "Recording submission…" : "Confirm external submission"}
        </button>
      </form>
    </div>
  );
}
