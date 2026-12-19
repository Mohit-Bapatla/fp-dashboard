import { Portal } from "@/components/campus/portal";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Frequently asked questions",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/faq",
});

export default async function FAQPage() {
  const { role } = await getMarketingViewer();
  return <Portal page="FAQ" role={role} year={new Date().getUTCFullYear()} />;
}
