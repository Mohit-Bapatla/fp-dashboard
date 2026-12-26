"use client";

import { useState, type ReactNode } from "react";

import { SubmitAction } from "@/components/dashboard/submit-action";

export function OrganizationRecordForm({
  action,
  children,
  redirectTo,
}: {
  action: (data: FormData) => Promise<void>;
  children: ReactNode;
  redirectTo: string;
}) {
  const [name, setName] = useState("");

  return (
    <form action={action} className="mt-5 grid gap-4 md:grid-cols-2">
      <input name="redirectTo" type="hidden" value={redirectTo} />
      <label className="text-sm font-medium text-foreground">
        Name
        <input
          className="workspace-field mt-2"
          name="name"
          onChange={(event) => setName(event.currentTarget.value.trim())}
          pattern=".*\S.*"
          required
          title="Enter an organization name."
        />
      </label>
      {children}
      <SubmitAction
        className="workspace-action md:w-fit"
        pendingLabel="Saving…"
        review={{
          heading: "Save this organization?",
          subject: name || "Check the organization name.",
          selection: "status",
          explanation:
            "An exact name match updates the existing organization. Verification is a separate review.",
          confirm: "Save organization",
        }}
      >
        Save organization
      </SubmitAction>
    </form>
  );
}
