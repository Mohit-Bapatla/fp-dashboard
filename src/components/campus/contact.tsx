import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { ArrowDown, ArrowRight, ArrowUp, ShieldCheck } from "lucide-react";
import { MailAddress } from "./contact-address";
import { siteConfig } from "@/lib/site-config";
import { SocialLinks } from "@/components/marketing/social-links";
import { GardenArt, ObjectArt } from "./artwork";
import { CampusLink } from "./campus-link";
import guide from "./guide.module.css";
import styles from "./contact.module.css";

const contacts = [
  {
    id: siteConfig.contact.generalSupport.id,
    art: "experience/letter",
    title: "Student & general help",
    description:
      "Questions about your account, an application or a listing? Send the page link and tell us what happened.",
    email: siteConfig.emails.support,
    mailto: siteConfig.mailto.support,
    link: "/sign-in",
    action: "Sign in to your workspace",
  },
  {
    id: "chapter-questions",
    art: "school",
    title: "School chapters",
    description:
      "To find a chapter, send us your school’s name and city. You can also apply to start one.",
    link: "/chapters",
    action: "Explore school chapters",
  },
  {
    id: siteConfig.contact.partnerships.id,
    art: "hospital",
    title: "Program partnerships",
    description:
      "Share your website, location, who can apply and what students would do.",
    email: siteConfig.emails.partnerships,
    mailto: siteConfig.mailto.partnerships,
    link: "/partners#steps",
    action: "Prepare a program inquiry",
  },
  {
    id: siteConfig.contact.fundraising.id,
    art: "experience/kit",
    title: "Giving & sponsorship",
    description:
      "Tell us what you’d like to support and any deadlines or funding restrictions.",
    email: siteConfig.emails.fundraising,
    mailto: siteConfig.mailto.fundraising,
    link: "/support",
    action: "See giving options",
  },
] as const;

export function Contact() {
  return (
    <div className={`fp-studio ${guide.guide} ${styles.desk}`} id="help-desk">
      <header className={guide.helpMast}>
        <div className={`${guide.wrap} ${guide.helpIntro}`}>
          <div>
            <EmphasizedHeading
              as="h1"
              before="Contact"
              emphasis="Future Physicians"
            />
            <div className={styles.shortcuts}>
              <CampusLink className={guide.link} href="#general-support">
                Find general support <ArrowDown size={17} aria-hidden />
              </CampusLink>
              <CampusLink className={guide.link} href="/faq">
                Read the FAQ <ArrowRight size={17} aria-hidden />
              </CampusLink>
            </div>
          </div>
          <GardenArt
            name="welcome"
            sizes="(max-width: 759px) 57vw, (max-width: 1280px) 37vw, 480px"
            eager
          />
        </div>
      </header>
      <div className={styles.privacy}>
        <div className={guide.wrap}>
          <ShieldCheck aria-hidden size={21} />
          <p id="mail-guidance">
            <strong>Email links open a draft.</strong> Do not email passwords,
            full identification documents, private student records or
            application materials.
          </p>
          <CampusLink className={guide.link} href="/privacy">
            Privacy policy <ArrowRight size={16} aria-hidden />
          </CampusLink>
        </div>
      </div>
      <div className={guide.wrap}>
        <div className={styles.directory}>
          {contacts.map((option) => (
            <article
              key={option.id}
              id={option.id}
              aria-labelledby={option.id + "-title"}
              tabIndex={-1}
            >
              <ObjectArt name={option.art} />
              <h2 id={option.id + "-title"}>{option.title}</h2>
              <p>{option.description}</p>
              <div className={styles.actions}>
                {"email" in option ? (
                  <>
                    <MailAddress email={option.email} href={option.mailto} />
                    <CampusLink className={guide.link} href={option.link}>
                      {option.action} <ArrowRight size={16} aria-hidden />
                    </CampusLink>
                  </>
                ) : (
                  <>
                    <CampusLink className={styles.email} href={option.link}>
                      {option.action} <ArrowRight size={19} aria-hidden />
                    </CampusLink>
                    <CampusLink className={guide.link} href="#general-support">
                      Ask about joining <ArrowUp size={16} aria-hidden />
                    </CampusLink>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
        <div className={styles.social}>
          <h2>Follow FP</h2>
          <SocialLinks label="Future Physicians public social channels" />
        </div>
      </div>
    </div>
  );
}
