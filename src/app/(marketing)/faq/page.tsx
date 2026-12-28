import { FAQ } from "@/components/campus/faq";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Frequently asked questions",
  description:
    "Find answers about applications, eligibility, student accounts, partner programs, chapters and events.",
  path: "/faq",
});

export default function FAQPage() {
  return <FAQ />;
}
