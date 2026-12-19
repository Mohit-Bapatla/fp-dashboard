import "@/components/campus/chapters.css";
import { Chapters } from "@/components/campus/chapters";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Chapters",
  description:
    "Join a Future Physicians chapter or bring one to your school. Explore meeting ideas and learn how to register a group.",
  path: "/chapters",
});

export default function ChaptersPage() {
  return <Chapters />;
}
