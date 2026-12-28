"use client";
import { createContext, type ReactNode } from "react";
import type { AppRole } from "@/lib/auth/roles";

export const ViewerRole = createContext<AppRole | null>(null);
export function ViewerProvider({
  role,
  children,
}: {
  role: AppRole | null;
  children: ReactNode;
}) {
  return <ViewerRole.Provider value={role}>{children}</ViewerRole.Provider>;
}
