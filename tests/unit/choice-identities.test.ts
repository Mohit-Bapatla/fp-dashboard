import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  assertReleaseIdentities,
  type ReviewedChoice,
} from "../../scripts/scale/choice-identities";

const portal = "https://campus.edu/placements";
const digest = (input: string) =>
  createHash("sha256").update(JSON.stringify(input)).digest("hex");
function fixture() {
  const evidence: Record<string, ReviewedChoice> = {};
  const rows = ["Community outreach", "Health policy"].map((label, i) => {
    const sourceId = "placement-" + i;
    const id = "fpscaleo" + digest(sourceId).slice(0, 22);
    evidence[id] = {
      label,
      sourceId,
      selectionId: "choice-" + i,
      portal,
      authorityUrl: "https://campus.edu/rules",
      authoritySha256: digest("selection rules"),
      sectionSha256: digest("section-" + i),
      choiceRule:
        "Select two separate projects. Each project reviews its applicants independently.",
      researcher: "source",
      reviewer: "audit",
    };
    return {
      id,
      title: label + " project",
      organizationId: "host",
      officialSourceUrl: portal,
      officialApplicationUrl: portal,
      applicationInstructions: "On the placement list choose " + label + ".",
      verificationNotes: sourceId + " reviewed",
    };
  });
  return { rows, evidence };
}

describe("independently reviewed choices on a shared application portal", () => {
  it("accepts unique named options with shared or distinct source pages", () => {
    const { rows, evidence } = fixture();
    expect(() => assertReleaseIdentities(rows, evidence)).not.toThrow();
    rows[0].officialSourceUrl = "https://campus.edu/first";
    rows[1].officialSourceUrl = "https://campus.edu/second";
    expect(() => assertReleaseIdentities(rows, evidence)).not.toThrow();
  });
  it("rejects a shared source, unreviewed portal and a missing member", () => {
    const { rows, evidence } = fixture();
    expect(() => assertReleaseIdentities(rows)).toThrow();
    delete evidence[rows[1].id];
    expect(() => assertReleaseIdentities(rows, evidence)).toThrow();
    rows[1].officialApplicationUrl = portal + "/other";
    expect(() => assertReleaseIdentities(rows, evidence)).toThrow();
  });
  it.each(["selectionId", "sourceId", "sectionSha256", "label"] as const)(
    "rejects a repeated %s",
    (key) => {
      const { rows, evidence } = fixture();
      evidence[rows[1].id][key] = evidence[rows[0].id][key];
      expect(() => assertReleaseIdentities(rows, evidence)).toThrow();
    },
  );
  it.each(["authorityUrl", "authoritySha256", "choiceRule", "portal"] as const)(
    "fails on conflicting %s",
    (key) => {
      const { rows, evidence } = fixture();
      evidence[rows[1].id][key] += "2";
      expect(() => assertReleaseIdentities(rows, evidence)).toThrow();
    },
  );
  it("rejects an unbound record, self-review, generic instructions, duplicate title, and an unrelated host", () => {
    for (const field of ["identity", "self", "instructions", "title", "org"]) {
      const { rows, evidence } = fixture();
      const other = rows[1];
      if (field === "identity")
        other.verificationNotes = "not tied to a source";
      if (field === "self") evidence[other.id].reviewer = " SOURCE ";
      if (field === "instructions")
        other.applicationInstructions = "Go to the portal";
      if (field === "title")
        other.title = "  " + rows[0].title.toUpperCase() + " ";
      if (field === "org") other.organizationId = "someone-else";
      expect(() => assertReleaseIdentities(rows, evidence)).toThrow();
    }
  });
  it("requires no exception for unique links, including meaningful query parameters", () => {
    const { rows, evidence } = fixture();
    rows[1].officialSourceUrl = rows[1].officialApplicationUrl =
      portal + "?clinic=other";
    expect(() => assertReleaseIdentities(rows)).not.toThrow();
    expect(() => assertReleaseIdentities(rows, evidence)).toThrow();
  });
  it.each([
    "https://www.campus.edu/placements/",
    "https://campus.edu/placements?utm_source=medical",
    portal + "#fake",
  ])("refuses a cosmetic URL change %s", (url) => {
    const { rows, evidence } = fixture();
    rows[1].officialSourceUrl = rows[1].officialApplicationUrl = url;
    expect(() => assertReleaseIdentities(rows)).toThrow();
    expect(() => assertReleaseIdentities(rows, evidence)).toThrow();
  });
});
