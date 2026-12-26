import { clerkEmailCodeLocalization } from "@/lib/auth/clerk-email-code-localization";

export function AccountFormLoading({ signup = false }: { signup?: boolean }) {
  const { title, subtitle } = signup
    ? clerkEmailCodeLocalization.signUp.start
    : clerkEmailCodeLocalization.signIn.start;
  return (
    <div role="status" className="space-y-6 text-center">
      <div>
        <h1 className="font-display text-[clamp(2rem,4vw,2.8rem)] leading-[1.06] font-[550] tracking-[-.042em]">
          {title}
        </h1>
        <p className="mt-1 text-[.95rem] leading-[1.55] text-muted-foreground">
          {subtitle}
        </p>
      </div>
      <div className="flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-primary">
        <span
          aria-hidden
          className="size-4 rounded-full border-2 border-primary border-t-transparent motion-safe:animate-spin"
        />
        Loading the secure account form…
      </div>
      <div aria-hidden className="space-y-5">
        <div className="h-12 rounded-full border border-border" />
        <div className="mx-auto h-4 w-10 rounded-md bg-muted" />
        <div className="h-4 w-28 rounded-md bg-muted" />
        <div className="h-12 rounded-xl border border-border" />
        {signup && (
          <>
            <div className="h-4 w-24 rounded-md bg-muted" />
            <div className="h-12 rounded-xl border border-border" />
          </>
        )}
        <div className="h-12 rounded-full bg-muted" />
      </div>
    </div>
  );
}
