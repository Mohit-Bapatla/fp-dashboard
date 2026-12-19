import { Portal } from "@/components/campus/portal";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Global Healthcare Seminar",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/events/global-healthcare-seminar-2025",
});

export default async function SeminarPage() {
  const { role } = await getMarketingViewer();
  return (
    <Portal page="Seminar" role={role} year={new Date().getUTCFullYear()} />
  );
}
