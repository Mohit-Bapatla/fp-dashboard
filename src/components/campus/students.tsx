import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { ArrowUpRight } from "lucide-react";
import { destinations } from "./content";
import { CampusLink } from "./campus-link";
import { ModelImage } from "./model-image";
import { photos } from "./photos";
import { StoryLink } from "./story-link";
import { StoryQuestions } from "./story-questions";
import { StudentGuide, StudentKit } from "./student-guides";
import story from "./public-story.module.css";
import css from "./students.module.css";

const interests = [
  ["Research", "Work with a lab team", destinations.research],
  ["Shadowing", "Observe a clinician", destinations.shadowing],
  ["Volunteering", "Serve your community", destinations.volunteering],
  ["Internships", "Learn on the job", destinations.internship],
];

function InterestGuide() {
  return (
    <section aria-labelledby="interests-title" className={css.start}>
      <div className={`${story.wrap} ${css.intro}`}>
        <div className={css.invitation}>
          <EmphasizedHeading
            as="h1"
            id="interests-title"
            before="What would you"
            emphasis="like to try?"
          />
          <p className={story.lead}>
            Join a lab, shadow a clinician, volunteer or try an internship. Find
            a program that fits your schedule and grade.
          </p>
          <div className={story.actions}>
            <StoryLink href="#interests" primary>
              Explore by interest
            </StoryLink>
            <StoryLink href="#application-guide">How to apply</StoryLink>
          </div>
        </div>
        <figure className={css.researcher}>
          <picture>
            <source
              media="(max-width: 465px)"
              type="image/avif"
              srcSet="/model/compact/researcher-strip.avif"
            />
            <source
              media="(max-width: 465px)"
              srcSet="/model/researcher-strip.webp"
            />
            <ModelImage
              src="/model/researcher.webp"
              width={860}
              height={484}
              alt={photos.researcher.alt}
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </picture>
          <figcaption className={story.credit}>
            Illustrative photo · {photos.researcher.photographer}
          </figcaption>
        </figure>
      </div>
      <nav
        id="interests"
        aria-label="Find opportunities by interest"
        className={`${story.dark} ${css.interests}`}
      >
        <div className={story.wrap}>
          {interests.map(([label, description, href]) => (
            <CampusLink href={href} key={href}>
              <strong>{label}</strong>
              <span>{description}</span>
              <ArrowUpRight size={23} strokeWidth={1.8} aria-hidden />
            </CampusLink>
          ))}
        </div>
        <div className={story.wrap}>
          <StoryLink href={destinations.directory}>
            Browse all opportunities
          </StoryLink>
        </div>
      </nav>
    </section>
  );
}

export function Students() {
  return (
    <div className={`fp-studio ${story.page}`}>
      <InterestGuide />
      <StudentKit />
      <StudentGuide />
      <StoryQuestions />
      <aside
        className={`${story.wrap} ${css.community}`}
        aria-label="Meet other students"
      >
        <h2>Learn with others.</h2>
        <StoryLink href={destinations.chapters}>
          Join or start a chapter
        </StoryLink>
        <StoryLink href={destinations.events}>Hear from speakers</StoryLink>
      </aside>
    </div>
  );
}
