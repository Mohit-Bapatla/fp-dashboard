import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { BrandMark } from "@/components/shared/brand-mark";
import { type AppRole } from "@/lib/auth/roles";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { cn } from "@/lib/utils";

import { getDashboardEntryAction } from "./dashboard-entry-button";
import { DesktopExploreMenu } from "./desktop-explore-menu";
import { MobileNavigation } from "./mobile-navigation";
import { primaryButtonClass } from "./page-shell";
import { NavigationLink } from "./navigation-link";

const primaryNavigation = [
  { href: "/students", label: "Students" },
  { href: "/partners", label: "Program partners" },
  { href: "/chapters", label: "Chapters" },
  { href: "/about", label: "About" },
  { href: "/support", label: "Support us" },
];

const navLinkClass =
  "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-foreground transition hover:bg-blue-surface hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function getMarketingHeaderActions(role: AppRole | null) {
  const account = getDashboardEntryAction({ role });

  return {
    account: {
      href: account.href,
      label: role ? "Dashboard" : account.label,
      ...(account.prefetch === false ? { prefetch: false as const } : {}),
    },
    showSignIn: role === null,
  };
}

export async function MarketingHeader() {
  const { role } = await getMarketingViewer();
  const actions = getMarketingHeaderActions(role);
  const accountAction = (
    <Link
      className={cn(primaryButtonClass, "w-full xl:w-auto")}
      href={actions.account.href}
      prefetch={false}
    >
      {actions.account.label}
      <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  );

  return (
    <header className="fp-mast" data-mast>
      <div className="fp-mast-row">
        <BrandMark />
        <nav
          aria-label="Primary navigation"
          className="hidden items-center xl:flex"
        >
          <DesktopExploreMenu />
          {primaryNavigation.map(({ href, label }) => (
            <NavigationLink key={href} href={href} className={navLinkClass}>
              {label}
            </NavigationLink>
          ))}
        </nav>
        <div className="fp-tools">
          <Link
            className={cn(navLinkClass, "hidden sm:inline-flex")}
            prefetch={false}
            href={actions.showSignIn ? "/sign-in" : actions.account.href}
          >
            {actions.showSignIn ? "Sign In" : actions.account.label}
          </Link>
          <NavigationLink className="fp-browse" href="/opportunities">
            <span className="fp-find">Find opportunities</span>
            <span className="fp-short">Opportunities</span>
            <ArrowRight aria-hidden="true" size={16} />
          </NavigationLink>
          <MobileNavigation
            accountAction={accountAction}
            signedIn={!actions.showSignIn}
          />
        </div>
      </div>
    </header>
  );
}
