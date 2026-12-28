import type { MatchExplanation } from "@/lib/matching/explanations";

function ExplanationList({ items, title }: { items: string[]; title: string }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="font-bold">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function MatchExplanationPanel({
  explanation,
}: {
  explanation: MatchExplanation;
}) {
  return (
    <div className="mt-4 space-y-4">
      <ExplanationList
        items={explanation.whyRecommended}
        title="Why this may fit"
      />
      <ExplanationList
        items={explanation.matchedSkills}
        title="Matched resume skills"
      />
      <ExplanationList
        items={explanation.possibleGaps}
        title="Consider before applying"
      />
      <ExplanationList
        items={explanation.improvementTips}
        title="How to improve your matches"
      />
    </div>
  );
}
