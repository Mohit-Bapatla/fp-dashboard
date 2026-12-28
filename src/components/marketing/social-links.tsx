import { siteConfig } from "@/lib/site-config";
import { SocialIcon } from "./social-icons";
import styles from "./footer.module.css";
const socialLinks = [
  {
    ariaLabel: "Follow Future Physicians on Instagram",
    href: siteConfig.links.instagram,
    platform: "instagram",
  },
  {
    ariaLabel: "Follow Future Physicians on TikTok",
    href: siteConfig.links.tiktok,
    platform: "tiktok",
  },
  {
    ariaLabel: "Follow Future Physicians on LinkedIn",
    href: siteConfig.links.linkedin,
    platform: "linkedin",
  },
] as const;

export function SocialLinks({
  label = "Future Physicians social channels",
}: {
  label?: string;
}) {
  return (
    <div aria-label={label} className={styles.socials} role="group">
      {socialLinks.map(({ ariaLabel, href, platform }) => (
        <a
          aria-label={ariaLabel}
          data-social-link={platform}
          href={href}
          key={platform}
          rel="noopener noreferrer"
          target="_blank"
        >
          <SocialIcon className="size-6" platform={platform} />
        </a>
      ))}
    </div>
  );
}
