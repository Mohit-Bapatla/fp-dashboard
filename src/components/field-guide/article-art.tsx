import { ModelImage } from "@/components/campus/model-image";

// Spot art is illustrative. Only the text and cited host sources describe
// actual programs. The image is decorative and has no implied affiliation.
const scenes: Record<string, string> = {
  "high-school": "guide/arrival-sm",
  "compare-careers": "guide/cardfile-sm",
  "clinical-experience": "guide/shadowing",
  "shadow-a-doctor": "guide/shadowing",
  "hospital-volunteering": "guide/volunteering",
  "first-research": "guide/research",
  "community-college": "guide/cardfile-sm",
  "email-a-professor": "atelier/postbox-sm",
  "research-interview": "guide/mentorship",
  "remote-research": "atelier/induction-sm",
  "research-resume": "atelier/review-table-sm",
  deadlines: "atelier/portfolio-sm",
  "paid-internships": "guide/internship",
  "summer-costs": "atelier/portfolio-sm",
  recommendations: "atelier/postbox-sm",
};
export function ArticleArt({ slug }: { slug: string }) {
  return (
    <ModelImage
      src={"/model/" + (scenes[slug] ?? "atelier/review-table-sm") + ".webp"}
      width={300}
      height={240}
      loading="eager"
    />
  );
}
