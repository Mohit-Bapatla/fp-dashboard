import { PartnerSetup } from "@/components/auth/partner-setup";
export default function PartnerOnboardingLoading() {
  return (
    <PartnerSetup mode="loading">
      <p role="status" className="mb-6 text-base text-muted-foreground">
        Checking workspace access…
      </p>
      <div className="space-y-6" aria-hidden>
        {[1, 2, 3].map((line) => (
          <div key={line}>
            <div className="mb-3 h-4 w-1/3 rounded-sm bg-muted" />
            <div className="h-12 rounded-lg border border-border" />
          </div>
        ))}
      </div>
    </PartnerSetup>
  );
}
