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

// Only warm editorial destinations after deliberate pointer movement or
// keyboard focus. Scroll, hydration and route changes can put a new link
// under a stationary pointer, firing pointerenter without any user intent.
const editorialPath =
  /^\/(?:about|chapters|contact|events(?:\/global-healthcare-seminar-2025)?|faq|impact|opportunities|partners|programs|students|support)?(?:#.*)?$/;

export function PublicLink({
  children,
  href,
  prefetch,
  onFocus,
  onBlur,
  onPointerMove,
  onPointerLeave,
  ...props
}: Props) {
  const [interested, setInterested] = useState(false);
  const canWarm = editorialPath.test(href) && prefetch !== false;
  return (
    <Link
      {...props}
      href={href}
      prefetch={canWarm ? interested : (prefetch ?? false)}
      onPointerMove={(event) => {
        if (
          canWarm &&
          !interested &&
          event.pointerType !== "touch" &&
          (event.movementX || event.movementY)
        )
          setInterested(true);
        onPointerMove?.(event);
      }}
      onPointerLeave={(event) => {
        if (interested) setInterested(false);
        onPointerLeave?.(event);
      }}
      onFocus={(event) => {
        if (canWarm && event.currentTarget.matches(":focus-visible"))
          setInterested(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        if (interested) setInterested(false);
        onBlur?.(event);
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
