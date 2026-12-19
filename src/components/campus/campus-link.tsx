import { PublicLink } from "@/components/marketing/navigation-link";
import type { ComponentProps } from "react";

type Props = ComponentProps<"a"> & { href: string; prefetch?: boolean };

// Keep normal browser behavior for in-page targets, mail and external services.
export function CampusLink({ href, prefetch, ...props }: Props) {
  if (!href.startsWith("/") || href.startsWith("//"))
    return <a href={href} {...props} />;
  const gated =
    /^\/(dashboard|sign-in|sign-up|partner-onboarding)(?:[/?#]|$)/.test(href);
  return (
    <PublicLink href={href} prefetch={gated ? false : prefetch} {...props} />
  );
}
