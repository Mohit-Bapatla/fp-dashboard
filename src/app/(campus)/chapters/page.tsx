import { Portal } from "@/components/campus/portal";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Chapters",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/chapters",
});

export default async function ChaptersPage() {
  const { role } = await getMarketingViewer();
  return (
    <Portal page="Chapters" role={role} year={new Date().getUTCFullYear()} />
  );
}
