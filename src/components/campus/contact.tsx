"use client";

import { ArrowDown, ArrowRight, Mail, ShieldCheck } from "lucide-react";
import { GardenArt, ObjectArt, GuideLink } from "./shared";
import * as React from "react";
import { siteConfig } from "@/lib/site-config";
import { SocialLinks } from "@/components/marketing/social-links";
import { CampusLink } from "./campus-link";

const contactOptions = [
  {
    ...siteConfig.contact.generalSupport,
    title: "Student & general help",
    image: "bag",
    description:
      "Get help with an account, an application or an incorrect listing. For general questions, start here too.",
    email: siteConfig.emails.support,
    mailto: siteConfig.mailto.support,
    link: "/sign-in",
    action: "Sign in to your workspace",
  },
  {
    id: "chapter-questions",
    title: "School chapters",
    image: "school",
    description:
      "Ask whether your school has a chapter. To start a new one, review the steps and use the official form.",
    link: "/chapters",
    action: "Explore school chapters",
  },
  {
    ...siteConfig.contact.partnerships,
    title: "Program partnerships",
    image: "hospital",
    description:
      "Tell outreach about the program you could host, where it takes place and who can apply.",
    email: siteConfig.emails.partnerships,
    mailto: siteConfig.mailto.partnerships,
    link: "/partners#steps",
    action: "Prepare a program inquiry",
  },
  {
    ...siteConfig.contact.fundraising,
    title: "Giving & sponsorship",
    image: "garden",
    description:
      "Discuss a grant, sponsorship, donation or in-kind gift. Include the purpose and any restrictions.",
    email: siteConfig.emails.fundraising,
    mailto: siteConfig.mailto.fundraising,
    link: "/support",
    action: "See giving options",
  },
];

export function Contact() {
  return (
    <div className="gd gd-desk" id="help-desk">
      <div className="gd-foyer">
        <div className="gd-wrap">
          <div className="gd-greeting">
            <p className="gd-label">Contact Future Physicians</p>
            <h1>
              {"Who can "}
              <em>help?</em>
            </h1>
            <p className="gd-lead">
              Choose a team below. Email links open a draft in your mail app.
            </p>
            <div className="gd-actions">
              <CampusLink className="gd-go" href="#general-support">
                {"Find general support "}
                <ArrowDown size={17} aria-hidden />
              </CampusLink>
              <GuideLink href="/faq">Read the FAQ</GuideLink>
            </div>
          </div>
          <GardenArt
            name="welcome"
            sizes="(max-width: 739px) 80vw, (max-width: 1200px) 43vw, 530px"
            eager
          />
        </div>
      </div>
      <div className="gd-wrap">
        <div className="gd-boxes">
          {contactOptions.map((option) => (
            <article
              key={option.id}
              id={option.id}
              aria-labelledby={option.id + "-title"}
              tabIndex={-1}
            >
              <CampusLink
                href={"mailto" in option ? option.mailto : option.link}
                aria-label={"email" in option ? option.email : option.action}
                className="gd-inquiry"
              >
                <ObjectArt name={option.image} />
                <div>
                  <h2 id={option.id + "-title"}>{option.title}</h2>
                  <p>{option.description}</p>
                </div>
                <div className="gd-mailto">
                  {"email" in option ? (
                    <React.Fragment>
                      <Mail aria-hidden size={16} />
                      <span>{option.email}</span>
                    </React.Fragment>
                  ) : (
                    <React.Fragment>
                      {option.action}
                      <ArrowRight aria-hidden size={16} />
                    </React.Fragment>
                  )}
                </div>
              </CampusLink>
              {"email" in option ? (
                <GuideLink href={option.link}>{option.action}</GuideLink>
              ) : (
                <GuideLink href="#general-support">Ask about joining</GuideLink>
              )}
            </article>
          ))}
        </div>
        <section className="gd-letter" aria-labelledby="gd-safety-title">
          <div>
            <p className="gd-label">
              <ShieldCheck size={19} aria-hidden />
              Before you send
            </p>
            <h2 id="gd-safety-title">Protect private information.</h2>
          </div>
          <div>
            <p>
              Include the relevant page or program link and a short description.
              Do not email passwords, full identification documents, private
              student records or application materials. Use an authorized FP
              workflow for sensitive information.
            </p>
            <p>
              Signed-in students can report a listing issue in the opportunity
              workspace when that option is available.
            </p>
            <GuideLink href="/privacy">Read our privacy policy</GuideLink>
          </div>
        </section>
        <div className="gd-channels">
          <h2>Follow FP</h2>
          <SocialLinks label="Future Physicians public social channels" />
        </div>
      </div>
    </div>
  );
}
