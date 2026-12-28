import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { siteConfig } from "@/lib/site-config";
import { CampusLink } from "./campus-link";
import { ModelImage } from "./model-image";
import { photos } from "./photos";
import { PartnerRooms } from "./partner-rooms";
import { StoryLink } from "./story-link";
import { StoryQuestions } from "./story-questions";
import story from "./public-story.module.css";
import css from "./partners.module.css";

const partnerSignIn = "/sign-in?redirect_url=%2Fdashboard%2Fpartner";

function OrganizationAccess() {
  return (
    <section
      id="claim"
      className={`${story.wrap} ${css.access}`}
      aria-labelledby="claim-title"
    >
      <div>
        <EmphasizedHeading
          as="h2"
          id="claim-title"
          before="Manage your"
          emphasis="program."
        />
        <p>
          Already approved?{" "}
          <CampusLink href={partnerSignIn}>
            Sign in to your workspace
          </CampusLink>
        </p>
      </div>
      <div className={css.options}>
        <div>
          <h3>Already listed?</h3>
          <p>
            Sign in with your work email and enter your organization’s name as
            listed. We’ll check your authority with the institution before
            granting access. A public listing alone doesn’t establish a
            partnership.
          </p>
          <StoryLink href="/partner-onboarding" primary>
            Request organization access
          </StoryLink>
        </div>
        <div>
          <h3>New to FP Discover?</h3>
          <p>
            Set up a private workspace, draft requirements and deadlines, then
            submit your program for review. After approval you can track
            applications and close or archive finished programs.
          </p>
          <StoryLink href="/sign-up?redirect_url=%2Fpartner-onboarding">
            Create a workspace
          </StoryLink>
        </div>
      </div>
    </section>
  );
}

function Responsibilities() {
  return (
    <section
      id="responsibilities"
      aria-labelledby="gd-host-title"
      className={css.responsibilities}
    >
      <div className={`${story.wrap} ${css.process}`}>
        <EmphasizedHeading
          as="h2"
          id="gd-host-title"
          before="From listing"
          emphasis="to placement."
        />
        <figure>
          <picture>
            <source
              media="(max-width: 465px)"
              srcSet="/model/labcoach-strip.webp"
            />
            <ModelImage
              src="/model/labcoach.webp"
              width={860}
              height={1529}
              alt={photos.labcoach.alt}
              loading="lazy"
              decoding="async"
            />
          </picture>
          <figcaption className={story.credit}>
            Illustrative photo · {photos.labcoach.photographer}
          </figcaption>
        </figure>
        <div className={css.decisions}>
          <ol>
            <li>
              <h3>You set the requirements</h3>
              <p>
                Define who can apply, who will supervise students and what
                training or safety precautions the work requires.
              </p>
            </li>
            <li>
              <h3>We review the listing</h3>
              <p>
                Future Physicians reviews your organization and proposal before
                approving access. We check the source, eligibility, deadline and
                application process before publishing.
              </p>
            </li>
            <li>
              <h3>You make the decisions</h3>
              <p>
                Choose whom to accept and keep students informed of changes.
                Track applications, offers and confirmed placements separately.
                An offer alone doesn’t confirm a placement.
              </p>
            </li>
          </ol>
          <p className={story.note}>
            An inquiry doesn’t guarantee publication, applicant numbers,
            interviews or placements. Student profiles stay private. You can
            only see information authorized for your own opportunity and
            workflow.
          </p>
          <StoryLink href="/privacy">
            How we handle student information
          </StoryLink>
        </div>
      </div>
    </section>
  );
}

export function Partners() {
  return (
    <div className={`fp-studio ${story.page} ${css.partners}`}>
      <section id="steps" aria-labelledby="exp-host-head" className={css.intro}>
        <div className={story.wrap}>
          <div className={css.invitation}>
            <div>
              <EmphasizedHeading
                as="h1"
                id="exp-host-head"
                before="Host a"
                emphasis="student program."
              />
            </div>
            <div>
              <p className={story.lead}>
                Reach students looking for healthcare experience. List for free
                on FP Discover and keep your own application process.
              </p>
              <StoryLink href={siteConfig.contact.partnerships.href} primary>
                Contact our outreach team
              </StoryLink>
              <nav className={css.quick} aria-label="Returning partners">
                <CampusLink href="#claim">
                  Manage an existing listing
                </CampusLink>
                <CampusLink href={partnerSignIn}>Partner sign in</CampusLink>
              </nav>
            </div>
          </div>
          <PartnerRooms />
        </div>
      </section>
      <OrganizationAccess />
      <Responsibilities />
      <StoryQuestions partner />
      <aside className={`${story.wrap} ${css.sponsor}`}>
        <h2>Interested in funding a program?</h2>
        <StoryLink href="/sponsors">Explore sponsorship</StoryLink>
      </aside>
    </div>
  );
}
