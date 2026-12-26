import { ArrowLeft } from "lucide-react";
import { CampusLink } from "@/components/campus/campus-link";
import { DirectoryRecovery } from "@/components/opportunities/directory-recovery";

export default function OpportunityNotFound() {
  return (
    <DirectoryRecovery
      title="Opportunity not found"
      actions={
        <CampusLink href="/opportunities" className="fp-button">
          <ArrowLeft aria-hidden size={17} /> Browse opportunities
        </CampusLink>
      }
    >
      This link may be out of date, or the listing may no longer be public.
      Search the directory for current opportunities.
    </DirectoryRecovery>
  );
}
