import { Portal } from "@/components/campus/portal";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Program partners",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/partners",
});

export default async function PartnersPage() {
  const { role } = await getMarketingViewer();
  return (
    <Portal page="Partners" role={role} year={new Date().getUTCFullYear()} />
  );
}
