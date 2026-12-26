import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  HandHeart,
  Handshake,
  MessagesSquare,
  School,
} from "lucide-react";
import { MailAddress } from "./contact-address";
import { siteConfig } from "@/lib/site-config";
import { SocialLinks } from "@/components/marketing/social-links";
import { GardenArt } from "./artwork";
import { CampusLink } from "./campus-link";
import guide from "./guide.module.css";
import styles from "./contact.module.css";

const contacts = [
  {
    id: siteConfig.contact.generalSupport.id,
    icon: MessagesSquare,
    title: "Student & general help",
    description:
      "For help with an account, application or incorrect listing, include the page link and what happened. General questions are welcome too.",
    email: siteConfig.emails.support,
    mailto: siteConfig.mailto.support,
    link: "/sign-in",
    action: "Sign in to your workspace",
  },
  {
    id: "chapter-questions",
    icon: School,
    title: "School chapters",
    description:
      "To find a chapter, tell student support your school’s name and city. To start one, review the steps and use the official form.",
    link: "/chapters",
    action: "Explore school chapters",
  },
  {
    id: siteConfig.contact.partnerships.id,
    icon: Handshake,
    title: "Program partnerships",
    description:
      "Tell us what students would do, where the program takes place and who can apply. Include your organization’s website.",
    email: siteConfig.emails.partnerships,
    mailto: siteConfig.mailto.partnerships,
    link: "/partners#steps",
    action: "Prepare a program inquiry",
  },
  {
    id: siteConfig.contact.fundraising.id,
    icon: HandHeart,
    title: "Giving & sponsorship",
    description:
      "For a grant, sponsorship, donation or in-kind gift, describe what you’d like to support and any timing or funding restrictions.",
    email: siteConfig.emails.fundraising,
    mailto: siteConfig.mailto.fundraising,
    link: "/support",
    action: "See giving options",
  },
] as const;

export function Contact() {
  return (
    <div className={`fp-studio ${guide.guide} ${styles.desk}`} id="help-desk">
      <div className={`${guide.wrap} ${styles.layout}`}>
        <div className={styles.welcome}>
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
          <GardenArt
            name="welcome"
            sizes="(max-width: 539px) 37vw, (max-width: 939px) 38vw, (max-width: 1440px) 32vw, 430px"
            eager
          />
          <div className={styles.privacy}>
            <p id="mail-guidance">
              <strong>Email links open a draft in your mail app.</strong> Do not
              email passwords, full identification documents, private student
              records or application materials. Use an authorized FP workflow
              for sensitive information.
            </p>
            <CampusLink className={guide.link} href="/privacy">
              Read our privacy policy <ArrowRight size={16} aria-hidden />
            </CampusLink>
          </div>
        </div>

        <div className={styles.directory}>
          {contacts.map((option) => (
            <article
              key={option.id}
              id={option.id}
              aria-labelledby={option.id + "-title"}
              tabIndex={-1}
            >
              <h2 id={option.id + "-title"}>
                <option.icon aria-hidden strokeWidth={1.7} />
                {option.title}
              </h2>
              {"email" in option ? (
                <MailAddress email={option.email} href={option.mailto} />
              ) : (
                <CampusLink className={styles.email} href={option.link}>
                  {option.action} <ArrowRight size={19} aria-hidden />
                </CampusLink>
              )}
              <p>{option.description}</p>
              {option.id === siteConfig.contact.generalSupport.id && (
                <p className={styles.report}>
                  Signed-in students can also report a listing issue in the
                  opportunity workspace when that option is available.
                </p>
              )}
              {"email" in option ? (
                <CampusLink className={guide.link} href={option.link}>
                  {option.action} <ArrowRight size={16} aria-hidden />
                </CampusLink>
              ) : (
                <CampusLink className={guide.link} href="#general-support">
                  Ask about joining <ArrowUp size={16} aria-hidden />
                </CampusLink>
              )}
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
