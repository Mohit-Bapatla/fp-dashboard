import {
  CertificateStatus,
  ServiceHourVerificationStatus,
} from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";

export const certificateOptions = Object.values(CertificateStatus);
export const verificationOptions = Object.values(ServiceHourVerificationStatus);
export const serviceHourDirectoryScope = {
  opportunity: {
    visibility: "PUBLIC_DIRECTORY",
    organization: { isSystemPlaceholder: false },
  },
  partnerOrganization: { isSystemPlaceholder: false },
} satisfies Prisma.ServiceHourRecordWhereInput;

export type ServiceHourSearch = {
  certificate?: string;
  verification?: string;
  page?: string;
};

export function serviceHourFilters(params: ServiceHourSearch) {
  const certificate = certificateOptions.find(
    (value) => value === params.certificate,
  );
  const verification = verificationOptions.find(
    (value) => value === params.verification,
  );
  const filters: Record<string, string> = {};
  if (certificate) filters.certificate = certificate;
  if (verification) filters.verification = verification;
  return {
    certificate,
    verification,
    filters,
    where: {
      ...serviceHourDirectoryScope,
      ...(certificate && { certificateStatus: certificate }),
      ...(verification && { verificationStatus: verification }),
    } satisfies Prisma.ServiceHourRecordWhereInput,
  };
}

type ServiceHourGroup = {
  certificateStatus: CertificateStatus;
  verificationStatus: ServiceHourVerificationStatus;
  _count: { _all: number };
  _sum: { hours: number | null };
};

// Group totals use the entire directory. Page counts reflect both selected filters.
export function summarizeServiceHours(
  groups: ServiceHourGroup[],
  { certificate, verification }: ServiceHourSearch,
) {
  let total = 0;
  let pendingCertificates = 0;
  let verifiedHours = 0;
  let matching = 0;
  for (const group of groups) {
    total += group._count._all;
    if (group.certificateStatus === "PENDING_APPROVAL")
      pendingCertificates += group._count._all;
    if (group.verificationStatus === "VERIFIED")
      verifiedHours += group._sum.hours ?? 0;
    if (
      (!certificate || group.certificateStatus === certificate) &&
      (!verification || group.verificationStatus === verification)
    )
      matching += group._count._all;
  }
  return { total, pendingCertificates, verifiedHours, matching };
}
