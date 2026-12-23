import "@/components/campus/students.css";
import { Students } from "@/components/campus/students";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = createPublicMetadata({
  title: "Healthcare Experience for Students",
  description:
    "Find your first healthcare experience, check eligibility, save opportunities and keep track of applications.",
  path: "/students",
});

export default function StudentsPage() {
  return <Students />;
}
