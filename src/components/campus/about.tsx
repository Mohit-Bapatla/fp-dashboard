import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { seminar, siteConfig } from "@/lib/site-config";
import { destinations } from "./content";
import { CampusLink } from "./campus-link";
import { SceneArt } from "./artwork";
import { ModelImage } from "./model-image";
import { photos } from "./photos";
import { Commitments, Pathways } from "./about-guides";
import { StoryLink } from "./story-link";
import story from "./public-story.module.css";
import css from "./about.module.css";

export function About() {
  return (
    <div className={`fp-studio ${story.page}`}>
      <section
        id="our-story"
        className={css.mission}
        aria-labelledby="start-heading"
      >
        <div className={story.wrap}>
          <p className={css.about}>About Future Physicians</p>
          <EmphasizedHeading
            as="h1"
            id="start-heading"
            before="We help students find"
            emphasis="their way"
            after="into healthcare."
          />
          <div className={css.spread}>
            <figure className={css.lawn}>
              <picture className="contents">
                <source type="image/avif" srcSet="/model/compact/lawn.avif" />
                <ModelImage
                  src="/model/lawn.webp"
                  alt={photos.lawn.alt}
                  width={640}
                  height={427}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                />
              </picture>
              <picture className="contents">
                <source
                  type="image/avif"
                  media="(max-width: 470px)"
                  srcSet="/model/compact/crossing.avif"
                />
                <source
                  media="(max-width: 470px)"
                  srcSet="/model/atelier/crossing-sm.webp"
                />
                <SceneArt
                  name="crossing"
                  sizes="(max-width: 650px) 96vw, (max-width: 849px) 560px, (max-width: 1300px) 51vw, 720px"
                  eager
                />
              </picture>
              <figcaption className={story.credit}>
                Illustrative photo · {photos.lawn.photographer}
              </figcaption>
            </figure>
            <div className={css.intro}>
              <p>
                Which labs welcome high school students? How do you ask a doctor
                about shadowing?
              </p>
              <p>
                Finding a first opportunity can be hard when you don’t know
                anyone in medicine. Future Physicians brings healthcare programs
                together so you can compare requirements and see how to apply.
              </p>
              <p>
                On <time dateTime={seminar.isoDate}>{seminar.date}</time>,
                students put their questions to healthcare professionals at our{" "}
                <CampusLink
                  href={destinations.seminar}
                  className="font-semibold text-primary underline underline-offset-4"
                >
                  Global Healthcare Seminar
                </CampusLink>
                . At school, our chapters give classmates a place to keep the
                conversation going.
              </p>
              <div className={story.actions}>
                <StoryLink href="/programs" primary>
                  What we do
                </StoryLink>
                <StoryLink href="/impact">See our impact</StoryLink>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Pathways />
      <Commitments />
      <aside className={`${story.wrap} ${css.report}`}>
        <p>{siteConfig.fiscalSponsor.relationship}</p>
        <StoryLink href="/impact">Read our impact report</StoryLink>
        <StoryLink href="/contact">Contact Future Physicians</StoryLink>
      </aside>
    </div>
  );
}
