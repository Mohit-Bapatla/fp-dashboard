import { Programs } from "@/components/campus/programs";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Healthcare Programs, Volunteering and Research",
  description:
    "Explore volunteering, healthcare research, clinical shadowing and internship opportunities for students.",
  path: "/programs",
});

export default function ProgramsPage() {
  return <Programs />;
}
