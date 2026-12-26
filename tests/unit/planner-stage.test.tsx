import { renderToStaticMarkup } from "react-dom/server";
import { expect, describe, it } from "vitest";
import {
  ApplicationSnapshot,
  ContinueWorkspace,
} from "@/app/dashboard/student/home-content";
import { submittedStatuses } from "@/lib/applications/submission";

const draft = {
  id: "example",
  organizationName: "Sample program",
  opportunity: {
    title: "Summer project",
    visibility: "PUBLIC_DIRECTORY" as const,
    deadline: null,
  },
  progress: {
    percent: 50,
    completedRequired: 1,
    requiredTotal: 2,
    usesLegacyFallback: false,
  },
  nextAction: {
    href: "/dashboard/student/tasks",
    task: { title: "Check dates" },
  },
  status: "PLANNING" as const,
};
describe("student planner priorities", () => {
  it("shows preparation progress for a draft", () => {
    const markup = renderToStaticMarkup(
      <ApplicationSnapshot application={draft} />,
    );
    expect(markup).toContain("<progress");
    expect(markup).toContain("Check dates");
  });
  it.each(submittedStatuses)(
    "keeps the checklist secondary for %s while preserving task access",
    (status) => {
      const markup = renderToStaticMarkup(
        <ApplicationSnapshot application={{ ...draft, status }} />,
      );
      expect(markup).not.toContain("<progress");
      expect(markup).toContain("<summary");
      expect(markup).toContain("Preparation history");
      expect(markup).toContain("Check dates");
      expect(markup).toContain("/dashboard/student/applications/example");
    },
  );
  it("avoids repeating the planner task in the recent and all-applications views", () => {
    const markup = renderToStaticMarkup(
      <>
        <ContinueWorkspace recentWorkspace={draft} taskInPlanner />
        <ApplicationSnapshot application={draft} taskAlreadyShown />
      </>,
    );
    expect(markup).not.toContain("Check dates");
    expect(markup).not.toContain("Open next task");
    expect(markup).toContain("Continue workspace");
  });
});
