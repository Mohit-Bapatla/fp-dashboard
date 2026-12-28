import type { ApplicationStatus } from "@/generated/prisma/enums";
import { preparatoryApplicationStatuses } from "@/lib/student/application-workspace";

export const activeStatuses: ApplicationStatus[] = [
  ...preparatoryApplicationStatuses,
  "SUBMITTED",
  "UNDER_REVIEW",
  "INTERVIEW",
  "WAITLISTED",
  "ACCEPTED",
];
export const historyStatuses: ApplicationStatus[] = ["REJECTED", "WITHDRAWN"];
export const statusOptions = [...activeStatuses, ...historyStatuses];
const scopeByView = {
  active: activeStatuses,
  history: historyStatuses,
  all: undefined,
};

export function getApplicationFilters(params: {
  status?: string | string[];
  view?: string | string[];
}) {
  const status = statusOptions.find((option) => option === params.status) ?? "";
  // A status deep link takes precedence. Keep the visible view consistent
  // with the returned applications when a previous view would exclude it.
  const history = status
    ? historyStatuses.includes(status)
    : params.view === "history";
  const view = params.view === "all" ? "all" : history ? "history" : "active";
  return { status, view, statusScope: status ? [status] : scopeByView[view] };
}
