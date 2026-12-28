import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

import { SocialIcon } from "./social-icons";

const label = "Read on Substack";

export function SubstackNewsletterLink({ className }: { className?: string }) {
  return (
    <a
      aria-label={`${label} — Future Physicians newsletter`}
      className={cn("fp-button", className)}
      data-social-link="substack"
      href={siteConfig.links.newsletter}
      rel="noopener noreferrer"
      target="_blank"
      title="Future Physicians newsletter on Substack"
    >
      <span className="flex size-6 items-center justify-center overflow-hidden rounded-md bg-[#fff9ec]">
        <SocialIcon className="size-6" platform="substack" />
      </span>
      {label}
    </a>
  );
}
