import "@/components/campus/support.css";
import { getRevenue } from "@/lib/revenue-config";
import { Support } from "@/components/campus/support";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Support us",
  description:
    "Help more students explore healthcare through donations, grants, sponsorships and program support.",
  path: "/support",
});

export default function SupportPage() {
  return <Support revenue={getRevenue()} />;
}
