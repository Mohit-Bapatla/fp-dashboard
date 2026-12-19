import { Portal } from "@/components/campus/portal";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "From classroom to clinic",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/",
});

export default async function HomePage() {
  const { role } = await getMarketingViewer();
  return <Portal page="Home" role={role} year={new Date().getUTCFullYear()} />;
}
