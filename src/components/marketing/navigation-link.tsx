"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ComponentProps } from "react";

function PendingMark() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span className="nav-pending" role="status">
      <span className="sr-only">Loading page</span>
    </span>
  ) : null;
}

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

// The marketing layout reads the viewer per request. Only warm a public
// destination when someone points at it, taps it or focuses its link.
// This avoids fetching the entire directory or private workspaces on mount.
const editorialPath =
  /^\/(?:about|chapters|contact|events(?:\/global-healthcare-seminar-2025)?|faq|impact|opportunities|partners|programs|students|support)?(?:#.*)?$/;

export function PublicLink({
  children,
  href,
  prefetch,
  onFocus,
  onPointerEnter,
  ...props
}: Props) {
  const [interested, setInterested] = useState(false);
  const canWarm = editorialPath.test(href) && prefetch !== false;
  return (
    <Link
      {...props}
      href={href}
      prefetch={canWarm ? interested : prefetch}
      onPointerEnter={(event) => {
        if (canWarm) setInterested(true);
        onPointerEnter?.(event);
      }}
      onFocus={(event) => {
        if (canWarm) setInterested(true);
        onFocus?.(event);
      }}
    >
      {children}
      <PendingMark />
    </Link>
  );
}

export function NavigationLink({ href, ...props }: Props) {
  const current = usePathname();
  return (
    <PublicLink
      {...props}
      href={href}
      aria-current={
        current === href
          ? "page"
          : current.startsWith(href + "/")
            ? "location"
            : undefined
      }
    />
  );
}
