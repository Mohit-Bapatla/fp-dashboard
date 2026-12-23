import "@/components/campus/partners.css";
import { Partners } from "@/components/campus/partners";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Host a Student Healthcare Opportunity",
  description:
    "Connect your healthcare program with students. Learn how to offer a placement, host a workshop or reach the outreach team.",
  path: "/partners",
});

export default function PartnersPage() {
  return <Partners />;
}
