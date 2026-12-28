import { BrandMark } from "@/components/shared/brand-mark";
export default function AuthLoading() {
  return (
    <main
      aria-busy="true"
      id="auth-main"
      className="flex min-h-svh flex-col items-center justify-center gap-4 bg-[var(--brand-apricot)] px-4"
    >
      <BrandMark />
      <p role="status" className="text-sm text-muted-foreground">
        Loading your account…
      </p>
    </main>
  );
}
