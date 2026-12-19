import { Portal } from "@/components/campus/portal";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "About us",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/about",
});

export default async function AboutPage() {
  const { role } = await getMarketingViewer();
  return <Portal page="About" role={role} year={new Date().getUTCFullYear()} />;
}
