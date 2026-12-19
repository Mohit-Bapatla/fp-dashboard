import { preparableAvailabilityStatuses } from "./student-visibility";

type OpeningSchedule = {
  availabilityStatus: string;
  opensAt: Date | null;
  deadline: Date | null;
};

/** Display and reminder timing only. Submission still requires the full access checks. */
export function getOpeningTiming(
  { availabilityStatus, opensAt, deadline }: OpeningSchedule,
  now: Date,
) {
  if (
    !preparableAvailabilityStatuses.some(
      (status) => status === availabilityStatus,
    ) ||
    (deadline && deadline < now)
  )
    return null;

  if (opensAt && opensAt > now) {
    return deadline && opensAt > deadline ? "unconfirmed" : "scheduled";
  }
  // A scheduled time passing alone does not establish that applications opened.
  if (availabilityStatus === "OPENING_SOON") return "unconfirmed";
  return opensAt ? "opened" : null;
}
