import { Sponsors } from "@/components/campus/sponsors";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Sponsor a Student Healthcare Program",
  description:
    "Explore how your organization could support student research, school chapters or healthcare events and prepare a sponsorship inquiry for Future Physicians.",
  path: "/sponsors",
});

export default function SponsorsPage() {
  return <Sponsors />;
}
