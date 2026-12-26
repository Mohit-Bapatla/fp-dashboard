import { afterEach, describe, it, expect, vi } from "vitest";
import {
  collectionIds,
  sharedPath,
  widgetSnippet,
} from "@/lib/public/collections";
import { issueReferral, verifiedReferral } from "@/lib/public/referral";
import { guides, guideWhere } from "@/lib/public/guides";

afterEach(() => vi.unstubAllEnvs());
describe("public sharing", () => {
  it("keeps ordered distinct bounded listing IDs without arbitrary text", () => {
    expect(collectionIds("a,b,b,c,../../../,a,<>")).toEqual(["a", "b", "c"]);
    expect(collectionIds(["a", "b"])).toEqual([]);
    expect(
      collectionIds(Array.from({ length: 15 }, (_, i) => String(i)).join(",")),
    ).toHaveLength(12);
  });
  it("creates scriptless HTML without user-authored content", () => {
    const url =
      "https://futurephysicians.org" + sharedPath(["a", "b"], "example");
    expect(widgetSnippet(url, 2)).toContain("a%2Cb&amp;ref=example");
    expect(() => widgetSnippet("javascript:alert(1)", 1)).toThrow();
    expect(sharedPath([], null)).toBe("/opportunities");
  });
  it("rejects forged and self-attributed student codes", () => {
    vi.stubEnv("DISCOVER_REFERRAL_SECRET", "unit-test-signing-key");
    const ref = issueReferral("owner")!;
    expect(ref).not.toContain("owner");
    expect(verifiedReferral(ref, "owner")).toBeNull();
    expect(verifiedReferral(ref, "another")).toBe(ref);
    expect(verifiedReferral("c" + ref.slice(1))).toBeNull();
    expect(verifiedReferral([ref, ref].join(","))).toBeNull();
  });
  it("separates chapter, ambassador and school codes", () => {
    vi.stubEnv("DISCOVER_REFERRAL_SECRET", "unit-test-signing-key");
    const codes = (["a", "c", "h"] as const).map((channel) =>
      issueReferral("director", channel, "east-01"),
    );
    expect(new Set(codes).size).toBe(3);
    for (const code of codes) expect(verifiedReferral(code)).toBeTruthy();
    expect(issueReferral("director", "a", "public@example.org")).toBeNull();
  });
  it("fails closed if no signing material exists", () => {
    vi.stubEnv("DISCOVER_REFERRAL_SECRET", "");
    vi.stubEnv("CLERK_SECRET_KEY", "");
    expect(issueReferral("owner")).toBeNull();
    expect(verifiedReferral("s".repeat(33))).toBeNull();
  });
  it.each(guides)("uses public publication checks on $slug", (g) => {
    expect(guideWhere(g)).toMatchObject({
      AND: [
        {
          visibility: "PUBLIC_DIRECTORY",
          status: "PUBLISHED",
          verificationStatus: "VERIFIED",
          organization: {
            isSystemPlaceholder: false,
            verificationStatus: "VERIFIED",
          },
        },
        g.criteria,
      ],
    });
  });
});
