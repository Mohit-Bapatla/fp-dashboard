import type {
  PartnerStatus,
  PartnerVerificationStatus,
} from "@/generated/prisma/enums";

export function institutionStage(input: {
  status: PartnerStatus;
  verificationStatus: PartnerVerificationStatus;
  memberCount: number;
  opportunityCount: number;
  livePartnerOffer: boolean;
}) {
  if (input.verificationStatus === "SUSPENDED") return "Suspended";
  switch (input.status) {
    case "PARTNERED":
      if (input.verificationStatus !== "VERIFIED")
        return "Verification pending";
      return input.livePartnerOffer
        ? "Active opportunity provider"
        : "Verified institutional partner";
    case "CONTACTED":
    case "FOLLOW_UP_NEEDED":
    case "NO_RESPONSE":
      return "Contacted organization";
    case "INTERESTED":
    case "MEETING_SCHEDULED":
      return "Interested organization";
    case "PAUSED":
      return "Paused";
    case "REJECTED":
      return "Declined";
    default:
      return input.opportunityCount && !input.memberCount
        ? "Represented organization"
        : "Prospective partner";
  }
}
