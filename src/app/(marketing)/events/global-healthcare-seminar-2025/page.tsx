import { Seminar } from "@/components/campus/seminar";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Global Healthcare Seminar",
  description:
    "Watch the September 2025 Global Healthcare Seminar and learn about the students and speakers who took part.",
  path: "/events/global-healthcare-seminar-2025",
});

export default function SeminarPage() {
  return <Seminar />;
}
