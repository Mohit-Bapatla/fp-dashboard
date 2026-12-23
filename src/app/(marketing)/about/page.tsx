import "@/components/campus/about.css";
import { About } from "@/components/campus/about";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Our Mission and Student Community",
  description:
    "Learn how Future Physicians connects students with healthcare programs, clinicians and peers.",
  path: "/about",
});

export default function AboutPage() {
  return <About />;
}
