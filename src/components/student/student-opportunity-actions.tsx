"use client";

import { ChevronDown, Flag } from "lucide-react";
import { useActionState } from "react";

import { reportIncorrectOpportunity } from "@/app/dashboard/student/opportunities/[opportunityId]/correction-actions";
import { setFollowReopening } from "@/app/dashboard/student/saved/actions";

export function FollowOpportunity({
  id,
  awaitingOpening,
  openNow = false,
  following,
}: {
  id: string;
  awaitingOpening: boolean;
  openNow?: boolean;
  following: boolean;
}) {
  const [failed, change, pending] = useActionState(
    async (_failed: boolean, form: FormData) =>
      !(await setFollowReopening(form)),
    false,
  );
  const label = awaitingOpening
    ? following
      ? "Stop opening alerts"
      : "Follow for opening alert"
    : openNow
      ? following
        ? "Stop watching future openings"
        : "Watch future openings"
      : following
        ? "Stop reopening alerts"
        : "Follow for reopening";
  return (
    <form action={change}>
      <input name="opportunityId" type="hidden" value={id} />
      <input name="followReopening" type="hidden" value={String(!following)} />
      <button className="workspace-secondary" disabled={pending} type="submit">
        {pending ? "Updating alerts…" : label}
      </button>
      {failed ? (
        <p className="mt-2 text-sm text-error" role="alert">
          Couldn’t update alerts. Please try again.
        </p>
      ) : null}
    </form>
  );
}

export function ReportListing({ id }: { id: string }) {
  const [result, send, pending] = useActionState(
    async (
      _previous: Awaited<ReturnType<typeof reportIncorrectOpportunity>> | null,
      form: FormData,
    ) => reportIncorrectOpportunity(form),
    null,
  );
  return (
    <details className="group mt-6 border-t border-border pt-3">
      <summary className="flex min-h-11 list-none items-center gap-2 text-sm font-bold text-primary [&::-webkit-details-marker]:hidden">
        <Flag size={16} aria-hidden="true" />
        Report incorrect information
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="ml-auto transition group-open:rotate-180"
        />
      </summary>
      {result?.success ? (
        <p className="mt-3 text-sm font-semibold text-primary" role="status">
          Report received. Our team will review this listing.
        </p>
      ) : (
        <form action={send} className="mt-4 grid gap-4 text-sm font-bold">
          <input name="opportunityId" type="hidden" value={id} />
          <label>
            What needs correcting?
            <select
              className="workspace-field mt-2"
              name="category"
              defaultValue={result?.values.category}
            >
              <option value="BROKEN_LINK">Broken link</option>
              <option value="INCORRECT_DEADLINE">Incorrect deadline</option>
              <option value="ELIGIBILITY_ERROR">Eligibility error</option>
              <option value="PROGRAM_CLOSED">Program closed</option>
              <option value="DUPLICATE">Duplicate</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
          <label>
            What should the team verify? (optional)
            <textarea
              className="workspace-field mt-2"
              name="details"
              defaultValue={result?.values.details}
              rows={4}
              maxLength={2000}
            />
          </label>
          <label>
            Supporting source URL (optional)
            <input
              className="workspace-field mt-2"
              name="sourceUrl"
              type="url"
            />
          </label>
          {result?.error ? (
            <p role="alert" className="text-error">
              {result.error}
            </p>
          ) : null}
          <button
            className="workspace-action w-fit"
            type="submit"
            disabled={pending}
          >
            {pending ? "Sending…" : "Send report"}
          </button>
        </form>
      )}
    </details>
  );
}
