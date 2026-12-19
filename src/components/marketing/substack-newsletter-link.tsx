import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

import { SocialIcon } from "./social-icons";

const accessibleName = "Future Physicians newsletter on Substack";

export function SubstackNewsletterLink({ className }: { className?: string }) {
  return (
    <a
      aria-label={accessibleName}
      className={cn("fp-button", className)}
      data-social-link="substack"
      href={siteConfig.links.newsletter}
      rel="noopener noreferrer"
      target="_blank"
      title={accessibleName}
    >
      <span className="flex size-6 items-center justify-center overflow-hidden rounded-md bg-[#fff9ec]">
        <SocialIcon className="size-6" platform="substack" />
      </span>
      Read on Substack
    </a>
  );
}
