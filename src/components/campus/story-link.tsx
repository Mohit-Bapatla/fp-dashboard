import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Mail } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { CampusLink } from "./campus-link";
import story from "./public-story.module.css";

export function StoryLink({
  children,
  href,
  primary,
  external,
}: {
  children: ReactNode;
  href: string;
  primary?: boolean;
  external?: boolean;
}) {
  const Icon = external
    ? ArrowUpRight
    : href.startsWith("mailto:")
      ? Mail
      : ArrowRight;
  return (
    <CampusLink
      className={primary ? story.button : story.link}
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {children}
      <Icon size={18} strokeWidth={1.95} aria-hidden />
    </CampusLink>
  );
}

export function StoryAddress({
  office,
}: {
  office: "partnerships" | "fundraising";
}) {
  const [name, domain] = siteConfig.emails[office].split("@");
  return (
    <CampusLink href={siteConfig.mailto[office]} className={story.address}>
      <span>
        {name}@<wbr />
        {domain}
      </span>
    </CampusLink>
  );
}
