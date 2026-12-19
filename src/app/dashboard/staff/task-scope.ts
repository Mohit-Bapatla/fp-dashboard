import type { Prisma } from "@/generated/prisma/client";

export const visibleOutreachTaskScope = {
  AND: [
    {
      OR: [
        { partnerOrganizationId: null },
        { partnerOrganization: { isSystemPlaceholder: false } },
      ],
    },
    {
      OR: [
        { contactId: null },
        { contact: { organization: { isSystemPlaceholder: false } } },
      ],
    },
  ],
} satisfies Prisma.OutreachTaskWhereInput;
