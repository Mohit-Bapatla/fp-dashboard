"use client";

import { useClerk } from "@clerk/nextjs";
import {
  ArrowUpRight,
  ChevronDown,
  LifeBuoy,
  LogOut,
  Settings,
} from "lucide-react";
import Link from "next/link";

import type { DashboardRole } from "./role-config";
import styles from "./dashboard.module.css";
import { useEffect, useRef, useState } from "react";

import { createDashboardSignOutController } from "@/lib/auth/dashboard-sign-out";

export function getAccountInitials(displayName: string) {
  const parts = displayName
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return "FP";
  }

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function DashboardAccountMenu({
  displayName,
  role,
}: {
  displayName: string;
  role?: DashboardRole;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  const { signOut } = useClerk();
  const [error, setError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const isMounted = useRef(true);
  const [controller] = useState(() =>
    createDashboardSignOutController(signOut, () => {
      window.location.replace("/");
    }),
  );

  useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    function closeOutside(event: Event) {
      if (
        !isSigningOut &&
        menu.current?.open &&
        event.target instanceof Node &&
        !menu.current.contains(event.target)
      ) {
        menu.current.open = false;
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [isSigningOut]);

  const handleSignOut = () => {
    void controller.run({
      isActive: () => isMounted.current,
      setError,
      setPending: setIsSigningOut,
    });
  };

  return (
    <details
      aria-busy={isSigningOut}
      className={styles.accountMenu}
      data-sign-out-state={error ? "error" : isSigningOut ? "pending" : "idle"}
      onKeyDown={(event) => {
        if (
          event.key === "Escape" &&
          !isSigningOut &&
          event.currentTarget.open
        ) {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
      ref={menu}
    >
      <summary
        aria-label="Open account menu"
        onClick={(event) => {
          if (isSigningOut) event.preventDefault();
        }}
      >
        <span aria-hidden className={styles.avatar}>
          {getAccountInitials(displayName)}
        </span>
        <span className={styles.name}>{displayName}</span>
        <ChevronDown aria-hidden size={14} />
      </summary>
      <div
        className={styles.popover}
        onClick={(event) => {
          if (
            menu.current &&
            event.target instanceof Element &&
            event.target.closest("a")
          ) {
            menu.current.open = false;
          }
        }}
      >
        <p>{displayName}</p>
        {role && (
          <Link href={`/dashboard/${role}/settings`} prefetch={false}>
            <Settings aria-hidden size={17} /> Account settings
          </Link>
        )}
        <Link href="/dashboard/support" prefetch={false}>
          <LifeBuoy aria-hidden size={17} /> Support
        </Link>
        <Link href="/">
          <ArrowUpRight aria-hidden size={17} /> Public website
        </Link>
        <button disabled={isSigningOut} onClick={handleSignOut} type="button">
          <LogOut aria-hidden size={17} />
          {isSigningOut ? "Signing out..." : "Sign out"}
        </button>
        {error && (
          <p className="text-sm text-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </details>
  );
}
