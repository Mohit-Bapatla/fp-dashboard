import "@/components/campus/contact.css";
import { Contact } from "@/components/campus/contact";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Contact us",
  description:
    "Reach the Future Physicians team for student support, partnerships, chapter questions and fundraising.",
  path: "/contact",
});

export default function ContactPage() {
  return <Contact />;
}
