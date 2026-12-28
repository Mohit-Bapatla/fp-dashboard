import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { siteConfig } from "@/lib/site-config";
import type { RevenueProgress } from "@/lib/revenue";
import { CampusLink } from "./campus-link";
import { Greenhouse } from "./greenhouse";
import { StoryAddress, StoryLink } from "./story-link";
import { Grants, SupportMail } from "./support-guides";
import story from "./public-story.module.css";
import css from "./support.module.css";

export function Support({ revenue = null }: { revenue?: RevenueProgress }) {
  return (
    <div className={`fp-studio ${story.page}`}>
      <section
        id="progress"
        aria-labelledby="grow-title"
        className={css.progress}
      >
        <div className={`${story.wrap} ${css.intro}`}>
          <div className={css.invitation}>
            <EmphasizedHeading
              as="h1"
              id="grow-title"
              before="Help students take"
              emphasis="the first step."
            />
            <p className={story.lead}>
              Your gift can help a student find a lab, start a school chapter or
              meet a healthcare professional.
            </p>
            <div className={story.actions}>
              <StoryLink href={siteConfig.links.donation} primary external>
                Donate via HCB
              </StoryLink>
              <StoryLink href={siteConfig.contact.fundraising.href}>
                Discuss sponsorship
              </StoryLink>
            </div>
          </div>
          <div className={css.garden}>
            <Greenhouse revenue={revenue} />
          </div>
          <div className={css.context}>
            <nav aria-label="Ways to support Future Physicians">
              <CampusLink href="#donate">About donations</CampusLink>
              <CampusLink href="#ways-to-help">Other ways to give</CampusLink>
              <CampusLink href="#grants">Grants and sponsorship</CampusLink>
            </nav>
          </div>
        </div>
      </section>
      <SupportMail />
      <Grants />
      <section
        className={`${story.wrap} ${css.donate}`}
        id="donate"
        aria-labelledby="sponsor-title"
      >
        <div>
          <EmphasizedHeading
            as="h2"
            id="sponsor-title"
            before="Give through"
            emphasis="HCB."
          />
          <p>{siteConfig.fiscalSponsor.relationship}</p>
          <StoryLink href={siteConfig.links.donation} primary external>
            Open the donation page
          </StoryLink>
        </div>
        <div>
          <h3>Fiscal sponsorship</h3>
          <p>{siteConfig.fiscalSponsor.donationNotice}</p>
          <StoryLink href="https://hcb.hackclub.com/branding" external>
            Review HCB fiscal-sponsorship information
          </StoryLink>
        </div>
      </section>
      <aside className={`${story.wrap} ${css.offer}`}>
        <h2>Offering a program for students?</h2>
        <StoryLink href="/partners">Explore program partnerships</StoryLink>
        <StoryAddress office="partnerships" />
      </aside>
    </div>
  );
}
