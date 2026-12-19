import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { MailCheck } from "lucide-react";
import Link from "next/link";

import { OutreachAssistantForm } from "@/components/staff/outreach-assistant-form";
import { prisma } from "@/lib/db/prisma";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

function userName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
}) {
  return (
    [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email
  );
}

export default async function StaffOutreachAssistantPage() {
  await assertPlacementQueueAccess();

  const [organizations, contacts, placementRequests] = await Promise.all([
    prisma.partnerOrganization.findMany({
      where: { isSystemPlaceholder: false },
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
      },
    }),
    prisma.outreachContact.findMany({
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      select: {
        firstName: true,
        id: true,
        lastName: true,
        organizationId: true,
        organization: {
          select: {
            name: true,
          },
        },
      },
    }),
    prisma.placementRequest.findMany({
      where: {
        status: {
          notIn: ["PLACED", "CLOSED"],
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 100,
      select: {
        id: true,
        title: true,
        studentProfile: {
          select: {
            user: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    }),
  ]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Outreach assistant"
        title="AI Outreach Assistant"
        description="Generate editable partner outreach drafts from CRM context. Drafts are never sent, scheduled, saved, or automated."
      >
        <Link
          prefetch={false}
          className="workspace-secondary"
          href="/dashboard/staff/outreach"
        >
          Back to outreach
        </Link>
      </DashboardHeading>

      <OutreachAssistantForm
        contacts={contacts.map((contact) => ({
          id: contact.id,
          label: `${[contact.firstName, contact.lastName].filter(Boolean).join(" ")} - ${contact.organization.name}`,
          organizationId: contact.organizationId,
        }))}
        organizations={organizations.map((organization) => ({
          id: organization.id,
          label: organization.name,
        }))}
        placementRequests={placementRequests.map((request) => ({
          id: request.id,
          label: `${request.title} - ${userName(request.studentProfile.user)}`,
        }))}
      />

      <section className="workspace-panel">
        <MailCheck aria-hidden="true" className="h-5 w-5 text-primary" />
        <h2 className="mt-4 text-base font-semibold text-foreground">
          Human-controlled outreach
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          This assistant drafts copy only. Staff remain responsible for
          reviewing, editing, sending, and tracking all outreach.
        </p>
      </section>
    </div>
  );
}
