import { Portal } from "@/components/campus/portal";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Our impact",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/impact",
});

export default async function ImpactPage() {
  const { role } = await getMarketingViewer();
  return (
    <Portal page="Impact" role={role} year={new Date().getUTCFullYear()} />
  );
}
