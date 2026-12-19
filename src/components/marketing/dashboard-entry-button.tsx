import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { getDashboardEntryAction } from "@/lib/auth/dashboard-entry";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { cn } from "@/lib/utils";

import { primaryButtonClass, secondaryButtonClass } from "./page-shell";

export { getDashboardEntryAction } from "@/lib/auth/dashboard-entry";

export async function DashboardEntryButton({
  className,
  intent = "student",
  returnTo,
  variant = "primary",
}: {
  className?: string;
  intent?: "student" | "partner";
  returnTo?: string;
  variant?: "primary" | "secondary";
}) {
  const { role } = await getMarketingViewer();
  const action = getDashboardEntryAction({
    intent,
    returnTo,
    role,
  });
  const buttonClassName = cn(
    variant === "primary" ? primaryButtonClass : secondaryButtonClass,
    className,
  );
  const content = (
    <>
      {action.label}
      <ArrowRight aria-hidden="true" className="size-4" />
    </>
  );

  return (
    <Link
      className={buttonClassName}
      href={action.href}
      prefetch={action.prefetch}
    >
      {content}
    </Link>
  );
}
