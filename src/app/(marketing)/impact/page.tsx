import "@/components/campus/impact.css";
import { Impact } from "@/components/campus/impact";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Student Programs and Community Impact",
  description:
    "See reported participation in Future Physicians programs and events, and learn what each measure represents.",
  path: "/impact",
});

export default function ImpactPage() {
  return <Impact />;
}
