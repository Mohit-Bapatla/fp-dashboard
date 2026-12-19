import { Portal } from "@/components/campus/portal";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "For students",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/students",
});

export default async function StudentsPage() {
  const { role } = await getMarketingViewer();
  return (
    <Portal page="Students" role={role} year={new Date().getUTCFullYear()} />
  );
}
