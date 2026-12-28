import "@/components/campus/home.css";
import { Home } from "@/components/campus/home";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Healthcare Opportunities for Students",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/",
});

export default function HomePage() {
  return (
    <>
      <link
        rel="preload"
        as="image"
        type="image/avif"
        media="(max-width: 700px)"
        href="/model/compact/horizon-phone.avif"
        fetchPriority="high"
      />
      <Home />
    </>
  );
}
