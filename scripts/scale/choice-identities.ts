import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { isSafeExternalUrl } from "@/lib/security/safe-url";

type Identity = {
  id: string;
  title: string;
  organizationId: string;
  officialSourceUrl: string;
  officialApplicationUrl: string;
  applicationInstructions: string;
  verificationNotes: string;
};

export type ReviewedChoice = {
  sourceId: string;
  selectionId: string;
  label: string;
  portal: string;
  authorityUrl: string;
  authoritySha256: string;
  sectionSha256: string;
  choiceRule: string;
  researcher: string;
  reviewer: string;
};

const normalize = (s: string) =>
  s.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");

function portalKey(value: string) {
  assert(isSafeExternalUrl(value));
  const url = new URL(value);
  assert(
    url.protocol === "https:" && !url.port && !url.username && !url.password,
  );
  const params = Array.from(url.searchParams)
    .filter(([key]) => !/^(?:utm_|fbclid$|gclid$|mc_|ref$|source$)/i.test(key))
    .sort(([a, v], [b, w]) => a.localeCompare(b) || v.localeCompare(w));
  return JSON.stringify([
    url.hostname.replace(/^www\./, ""),
    url.pathname.replace(/\/+$/, "").toLowerCase(),
    params,
  ]);
}

function unique(values: string[]) {
  assert.equal(
    new Set(values).size,
    values.length,
    "Unresolved identity overlap",
  );
}

const sha = /^[a-f0-9]{64}$/;
const selectionKey = /^[A-Za-z0-9][A-Za-z0-9._:-]{1,149}$/;

// This offline guard covers a single reviewed import. It does not authorize
// any overlap with prior listings, which the live transaction checks separately.
export function assertReleaseIdentities(
  rows: Identity[],
  evidence?: Record<string, ReviewedChoice>,
) {
  unique(rows.map((row) => row.id));
  unique(
    rows.map((row) =>
      JSON.stringify([row.organizationId, normalize(row.title)]),
    ),
  );
  assert(
    evidence === undefined ||
      (evidence && typeof evidence === "object" && !Array.isArray(evidence)),
  );
  const seen = new Map<string, Identity[]>();
  for (const row of rows) {
    for (const key of new Set([
      portalKey(row.officialSourceUrl),
      portalKey(row.officialApplicationUrl),
    ])) {
      const list = seen.get(key) ?? [];
      list.push(row);
      seen.set(key, list);
    }
  }
  const reviewed = new Set<string>();
  for (const [key, group] of seen) {
    if (group.length < 2) continue;
    const first = group[0];
    // A repeated source alone cannot establish separate application choices.
    // Require the exact same unmodified application URL across all members.
    assert.equal(key, portalKey(first.officialApplicationUrl));
    const choices = group.map((row) => {
      assert(
        evidence && Object.hasOwn(evidence, row.id),
        "Missing independent choice review",
      );
      const choice = evidence[row.id];
      assert(choice && choice.researcher.trim() && choice.reviewer.trim());
      assert.notEqual(normalize(choice.researcher), normalize(choice.reviewer));
      assert.equal(row.organizationId, first.organizationId);
      assert.equal(row.officialApplicationUrl, first.officialApplicationUrl);
      assert.equal(choice.portal, row.officialApplicationUrl);
      assert.equal(new URL(choice.portal).hash, "");
      assert(
        [...new URL(choice.portal).searchParams.keys()].every(
          (k) => !/^(?:utm_|fbclid$|gclid$|mc_|ref$|source$)/i.test(k),
        ),
      );
      assert(
        isSafeExternalUrl(choice.authorityUrl) &&
          new URL(choice.authorityUrl).protocol === "https:",
      );
      assert(
        sha.test(choice.sectionSha256) && sha.test(choice.authoritySha256),
      );
      assert(
        selectionKey.test(choice.selectionId) &&
          selectionKey.test(choice.sourceId),
      );
      const hash = createHash("sha256")
        .update(JSON.stringify(choice.sourceId))
        .digest("hex");
      assert.equal(row.id, "fpscaleo" + hash.slice(0, 22));
      assert(row.verificationNotes.startsWith(choice.sourceId + " "));
      assert(
        choice.label.trim().length >= 4 &&
          choice.choiceRule.trim().length >= 40,
      );
      assert(
        row.applicationInstructions.includes(choice.label),
        "Missing named selection instructions",
      );
      reviewed.add(row.id);
      return choice;
    });
    for (const field of [
      "authorityUrl",
      "authoritySha256",
      "choiceRule",
    ] as const) {
      assert(
        choices.every((choice) => choice[field] === choices[0][field]),
        "Conflicting selection rules",
      );
    }
    for (const field of [
      "selectionId",
      "label",
      "sourceId",
      "sectionSha256",
    ] as const) {
      unique(choices.map((choice) => normalize(choice[field])));
    }
  }
  assert.deepEqual(
    Object.keys(evidence ?? {}).sort(),
    [...reviewed].sort(),
    "Unexpected choice review",
  );
}
