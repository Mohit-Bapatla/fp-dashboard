import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import { CampusLink } from "@/components/campus/campus-link";
import {
  primaryButtonClass,
  textLinkClass,
} from "@/components/marketing/page-shell";
import { siteConfig } from "@/lib/site-config";

export default function OpportunityNotFound() {
  return (
    <section
      aria-labelledby="missing-opportunity"
      className="bg-[linear-gradient(165deg,var(--brand-apricot),#fff7df_48%,#e4eedc)] px-5 py-7 sm:px-8 sm:py-9 lg:py-16"
    >
      <div className="mx-auto grid max-w-4xl items-center justify-items-center gap-5 text-center sm:grid-cols-[minmax(0,1fr)_28%] sm:gap-8 sm:text-left">
        <Image
          alt=""
          src="/model/beacon.webp"
          loading="eager"
          unoptimized
          width={566}
          height={548}
          className="h-auto w-28 drop-shadow-[0_12px_10px_#55380b24] sm:order-last sm:w-full"
        />
        <div>
          <p className="fp-overline">404 · Opportunity directory</p>
          <h1
            id="missing-opportunity"
            className="mt-3 font-display text-[clamp(2.3rem,5vw,4rem)] leading-none tracking-[-0.045em] text-balance"
          >
            Opportunity not found
          </h1>
          <p className="mt-4 max-w-[42ch] leading-relaxed text-pretty text-muted-foreground">
            The link may be out of date, or the listing may no longer be public.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 sm:justify-start">
            <CampusLink href="/opportunities" className={primaryButtonClass}>
              <ArrowLeft aria-hidden size={17} /> Browse opportunities
            </CampusLink>
            <CampusLink
              href={siteConfig.contact.generalSupport.href}
              className={textLinkClass}
            >
              Contact support <ArrowRight aria-hidden size={16} />
            </CampusLink>
          </div>
        </div>
      </div>
    </section>
  );
}
