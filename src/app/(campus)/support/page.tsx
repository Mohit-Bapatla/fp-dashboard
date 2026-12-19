import { Portal } from "@/components/campus/portal";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Support us",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/support",
});

export default async function SupportPage() {
  const { role } = await getMarketingViewer();
  return (
    <Portal page="Support" role={role} year={new Date().getUTCFullYear()} />
  );
}
