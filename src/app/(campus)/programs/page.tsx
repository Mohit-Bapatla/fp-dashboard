import { Portal } from "@/components/campus/portal";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Programs",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/programs",
});

export default async function ProgramsPage() {
  const { role } = await getMarketingViewer();
  return (
    <Portal page="Programs" role={role} year={new Date().getUTCFullYear()} />
  );
}
