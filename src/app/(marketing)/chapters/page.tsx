import "@/components/campus/chapters.css";
import { Chapters } from "@/components/campus/chapters";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Join or Start a Student Chapter",
  description:
    "Join a Future Physicians chapter or bring one to your school. Explore meeting ideas and learn how to register a group.",
  path: "/chapters",
});

export default function ChaptersPage() {
  return (
    <>
      <link
        rel="preload"
        as="image"
        type="image/avif"
        media="(max-width: 550px)"
        href="/model/compact/chapter-book.avif"
        fetchPriority="high"
      />
      <Chapters />
    </>
  );
}
