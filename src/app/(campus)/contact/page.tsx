import { Portal } from "@/components/campus/portal";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Contact us",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/contact",
});

export default async function ContactPage() {
  const { role } = await getMarketingViewer();
  return (
    <Portal page="Contact" role={role} year={new Date().getUTCFullYear()} />
  );
}
