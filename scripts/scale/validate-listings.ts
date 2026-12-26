// Pure, offline gate. Neither database clients nor deployment credentials are needed.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { isIP } from "node:net";
import {
  validateOpportunityForm,
  validateOpportunityOrganizationReadiness,
  validateOpportunityPublishReadiness,
  validatePartnerOrganizationForm,
} from "@/lib/admin/opportunity-validation";
import { isOpportunityDiscoverable } from "@/lib/opportunities/student-visibility";
import { isSafeExternalUrl } from "@/lib/security/safe-url";

const today = new Date().toISOString().slice(0, 10);
const form = (row: Record<string, unknown>) => {
  const result = new FormData();
  for (const [k, v] of Object.entries(row)) {
    if (v == null) continue;
    const text = Array.isArray(v) ? v.join("\n") : String(v);
    assert(
      !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]|<\s*\/?\s*[a-z!]/i.test(
        text,
      ) && text.length <= 5000,
      "Unsafe field " + k,
    );
    result.set(k, text);
  }
  return result;
};
const checkLink = (u: string) => {
  assert(isSafeExternalUrl(u));
  const p = new URL(u);
  assert(
    p.protocol === "https:" &&
      !p.port &&
      !isIP(p.hostname) &&
      p.hostname.includes(".") &&
      !/\.(invalid|test|example|internal|local|localhost)$|(?:^|\.)example\.(com|net|org)$/i.test(
        p.hostname,
      ),
  );
};
type Entry = {
  id: string;
  title: string;
  organizationId: string;
  officialSourceUrl: string;
  officialApplicationUrl: string;
  relationshipType: string;
  applicationMethod: string;
  status: string;
  verificationStatus: string;
  availabilityStatus: string;
  lastVerifiedAt: string;
  nextVerificationAt: string;
  deadline?: string;
  endsAt?: string;
  minimumGpa?: number;
  isRolling: boolean;
  shortDescription: string;
  description: string;
  eligibilityRequirements: string;
  applicationInstructions: string;
  verificationNotes: string;
};
const input = JSON.parse(readFileSync(0, "utf8")) as {
  rows: Entry[];
  hosts: {
    id: string;
    name: string;
    website: string;
    verificationStatus: string;
    status: string;
    verificationNotes: string;
    isSystemPlaceholder: boolean;
  }[];
};
assert(input.rows.length > 0 && input.rows.length <= 100);
const hosts = new Map(input.hosts.map((h) => [h.id, h]));
assert.equal(hosts.size, input.hosts.length);
for (const h of hosts.values()) {
  checkLink(h.website);
  assert(
    !h.isSystemPlaceholder &&
      h.verificationStatus === "VERIFIED" &&
      h.verificationNotes.length >= 50,
  );
  const valid = validatePartnerOrganizationForm(form(h));
  assert(valid.success, JSON.stringify(valid.success ? {} : valid.errors));
}
const seen = new Set<string>();
for (const x of input.rows) {
  assert(
    x.status === "PUBLISHED" &&
      x.verificationStatus === "VERIFIED" &&
      x.relationshipType === "EXTERNAL_PUBLIC" &&
      x.applicationMethod === "EXTERNAL_PORTAL",
  );
  assert(
    x.title.length >= 5 &&
      x.shortDescription.length >= 45 &&
      x.eligibilityRequirements.length >= 15 &&
      x.applicationInstructions.length >= 20 &&
      x.verificationNotes.length >= 40,
  );
  assert(
    x.lastVerifiedAt.slice(0, 10) === today &&
      Date.parse(x.nextVerificationAt) > Date.now(),
  );
  assert(x.isRolling === (x.availabilityStatus === "ROLLING"));
  assert(!x.deadline || Date.parse(x.deadline) > Date.now());
  assert(
    x.minimumGpa == null ||
      (Number.isFinite(x.minimumGpa) && x.minimumGpa >= 0 && x.minimumGpa <= 4),
  );
  checkLink(x.officialSourceUrl);
  checkLink(x.officialApplicationUrl);
  for (const k of [
    x.id,
    x.officialSourceUrl,
    x.officialApplicationUrl === x.officialSourceUrl
      ? "app:" + x.id
      : x.officialApplicationUrl,
    x.organizationId + ":" + x.title.trim().toLowerCase(),
  ]) {
    assert(!seen.has(k), "Unresolved identity overlap");
    seen.add(k);
  }
  const host = hosts.get(x.organizationId);
  assert(host);
  const data = form(x);
  for (const key of [
    "lastVerifiedAt",
    "nextVerificationAt",
    "deadline",
    "opensAt",
    "startsAt",
    "endsAt",
  ]) {
    const date = data.get(key);
    if (typeof date === "string") {
      assert(Number.isFinite(Date.parse(date)));
      data.set(key, date.slice(0, 10));
    }
  }
  const v = validateOpportunityForm(data);
  assert(v.success, JSON.stringify(v.success ? {} : v.errors));
  assert.equal(v.data.title, x.title);
  assert.equal(v.data.officialSourceUrl, x.officialSourceUrl);
  assert(
    validateOpportunityOrganizationReadiness({
      ...v.data,
      organizationVerificationStatus: "VERIFIED",
    }).ready,
  );
  assert(validateOpportunityPublishReadiness(v.data).ready);
  assert(
    isOpportunityDiscoverable({
      ...v.data,
      endsAt: x.endsAt ? new Date(x.endsAt) : null,
      deadline: x.deadline ? new Date(x.deadline) : null,
    }),
  );
}
console.log(
  JSON.stringify({
    validated: input.rows.length,
    hosts: hosts.size,
    day: today,
  }),
);
