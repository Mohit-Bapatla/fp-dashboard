import "@/components/campus/home.css";
import { Home } from "@/components/campus/home";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "From classroom to clinic",
  description:
    "Explore healthcare opportunities, programs and student chapters with Future Physicians.",
  path: "/",
});

export default function HomePage() {
  return <Home />;
}
