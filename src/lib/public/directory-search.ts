import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { GradeLevelCode } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db/prisma";
import { gradeLevelCodes } from "@/lib/matching/grade-levels";

// Domain vocabulary only. Never spell-correct compensation, age, geography,
// learning level or modality into a different requirement.
const aliases = new Map<string, string[]>([
  ["ai", ["artificial <-> intelligence"]],
  ["bioinformatics", ["computational <-> biology"]],
  ["cardio", ["cardiology", "cardiac"]],
  ["cardiology", ["cardiac"]],
  ["cancer", ["oncology"]],
  ["clinical", ["clinic"]],
  ["clinic", ["clinical"]],
  ["ed", ["emergency <-> department"]],
  ["emt", ["emergency <-> medical <-> technician"]],
  ["er", ["emergency <-> room", "emergency <-> medicine"]],
  ["icu", ["intensive <-> care"]],
  ["imaging", ["radiology"]],
  ["introductory", ["beginner", "intro"]],
  ["beginner", ["introductory", "entry <-> level"]],
  ["lab", ["laboratory", "research"]],
  ["laboratory", ["lab"]],
  ["med", ["medicine", "medical"]],
  ["medical", ["medicine"]],
  ["medicine", ["medical"]],
  ["mental", ["psychiatry"]],
  ["neuro", ["neurology", "neuroscience"]],
  ["oncology", ["cancer"]],
  ["paediatric", ["pediatric"]],
  ["pediatric", ["paediatric"]],
  ["peds", ["pediatrics", "paediatrics"]],
  ["premed", ["pre <-> med", "premedical"]],
  ["pt", ["physical <-> therapy"]],
  ["publichealth", ["public <-> health"]],
  ["research", ["laboratory", "lab"]],
  ["shadow", ["shadowing", "observation"]],
  ["shadowing", ["observation"]],
  ["volunteer", ["volunteering"]],
  ["montreal", ["montréal"]],
  ["montréal", ["montreal"]],
  ["quebec", ["québec"]],
  ["québec", ["quebec"]],
  ["sao", ["são"]],
  ["são", ["sao"]],
]);

const medicalTerms = [
  "biology",
  "biomedical",
  "cardiology",
  "clinical",
  "computational",
  "dentistry",
  "epidemiology",
  "experience",
  "genetics",
  "healthcare",
  "hospital",
  "internship",
  "internships",
  "laboratory",
  "medicine",
  "medical",
  "mentorship",
  "neurology",
  "neuroscience",
  "nursing",
  "oncology",
  "pediatrics",
  "pharmacy",
  "physician",
  "psychiatry",
  "psychology",
  "radiology",
  "research",
  "scholarship",
  "shadowing",
  "surgery",
  "therapy",
  "volunteer",
  "volunteering",
];

function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length < b.length) return oneEdit(b, a);
  let i = 0;
  while (i < b.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i + 1) === b.slice(i);
  if (a.slice(i + 1) === b.slice(i + 1)) return true;
  return (
    a[i] === b[i + 1] && b[i] === a[i + 1] && a.slice(i + 2) === b.slice(i + 2)
  );
}

const states = Object.entries({
  AL: "alabama",
  AK: "alaska",
  AZ: "arizona",
  AR: "arkansas",
  CA: "california",
  CO: "colorado",
  CT: "connecticut",
  DE: "delaware",
  FL: "florida",
  GA: "georgia",
  HI: "hawaii",
  ID: "idaho",
  IL: "illinois",
  IN: "indiana",
  IA: "iowa",
  KS: "kansas",
  KY: "kentucky",
  LA: "louisiana",
  ME: "maine",
  MD: "maryland",
  MA: "massachusetts",
  MI: "michigan",
  MN: "minnesota",
  MS: "mississippi",
  MO: "missouri",
  MT: "montana",
  NE: "nebraska",
  NV: "nevada",
  NH: "new hampshire",
  NJ: "new jersey",
  NM: "new mexico",
  NY: "new york",
  NC: "north carolina",
  ND: "north dakota",
  OH: "ohio",
  OK: "oklahoma",
  OR: "oregon",
  PA: "pennsylvania",
  RI: "rhode island",
  SC: "south carolina",
  SD: "south dakota",
  TN: "tennessee",
  TX: "texas",
  UT: "utah",
  VT: "vermont",
  VA: "virginia",
  WA: "washington",
  WV: "west virginia",
  WI: "wisconsin",
  WY: "wyoming",
  DC: "district of columbia",
  PR: "puerto rico",
  GU: "guam",
  VI: "us virgin islands",
  AS: "american samoa",
  MP: "northern mariana islands",
}).map(([code, name]) => ({ code: code.toLowerCase(), name }));

const stopWords = new Set([
  "a",
  "an",
  "and",
  "at",
  "by",
  "for",
  "in",
  "of",
  "on",
  "only",
  "or",
  "the",
  "to",
  "with",
  "opportunity",
  "opportunities",
]);
const secondary = gradeLevelCodes.filter((code) => code.startsWith("HS_"));
const undergraduate = gradeLevelCodes.filter((code) =>
  code.startsWith("COLLEGE_"),
);

type SearchPlan = {
  terms: string[];
  age?: number;
  gradeGroups: GradeLevelCode[][];
  formats: string[][];
  compensation: string[][];
  regions: { code: string; name: string }[];
  invalid?: boolean;
};

// Build only from letters and digits, plus operators from our own vocabulary.
// User punctuation is never interpreted as a tsquery operator or a SQL pattern.
export function parseDirectorySearch(raw: string): SearchPlan {
  const plan: SearchPlan = {
    terms: [],
    gradeGroups: [],
    formats: [],
    compensation: [],
    regions: [],
  };
  const input = raw.trim().slice(0, 120).normalize("NFC");
  if (!input) return plan;
  if (input.includes("\0")) return { ...plan, invalid: true };
  const tokens = input.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  for (let i = 0; i < tokens.length; i++) {
    const term = tokens[i];
    const next = tokens[i + 1];
    const after = tokens[i + 2];
    if ((term === "age" || term === "aged") && /^\d{1,2}$/.test(next)) {
      if (plan.age != null) plan.invalid = true;
      plan.age = Number(next);
      i++;
      continue;
    }
    if (
      /^\d{1,2}$/.test(term) &&
      /^years?$/.test(next) &&
      /^olds?$/.test(after)
    ) {
      if (plan.age != null) plan.invalid = true;
      plan.age = Number(term);
      i += 2;
      continue;
    }
    if (
      (term === "high" && next === "school") ||
      term === "hs" ||
      term === "college"
    ) {
      const grades = term === "college" ? undergraduate : secondary;
      if (term === "high") i++;
      const year = ["freshman", "sophomore", "junior", "senior"].indexOf(
        tokens[i + 1]?.replace(/s$/, "").replace(/^freshmen$/, "freshman"),
      );
      if (year >= 0) {
        plan.gradeGroups.push([grades[year]]);
        i++;
      } else if (term !== "college" || /^students?$/.test(tokens[i + 1])) {
        plan.gradeGroups.push(grades);
      } else {
        plan.terms.push("(college)");
      }
      if (/^students?$/.test(tokens[i + 1])) i++;
      continue;
    }
    if (/^undergrad(uate)?s?$/.test(term)) {
      plan.gradeGroups.push(undergraduate);
      if (/^students?$/.test(next)) i++;
      continue;
    }
    if (/^gr(aduate|ad)$/.test(term) && /^students?$/.test(next)) {
      plan.gradeGroups.push(["GRADUATE"]);
      i++;
      continue;
    }
    if (/^med(ical)?$/.test(term) && /^students?$/.test(next)) {
      plan.gradeGroups.push(["MEDICAL"]);
      i++;
      continue;
    }
    if (/^(9|10|11|12)th$/.test(term) && /^grade(rs?)?$/.test(next)) {
      plan.gradeGroups.push([`HS_${parseInt(term, 10)}` as GradeLevelCode]);
      i++;
      continue;
    }
    if (
      (term === "paid" && next === "or" && /^stipend(ed|s)?$/.test(after)) ||
      (term === "stipend" && next === "or" && after === "paid")
    ) {
      plan.compensation.push(["paid", "stipend", "stipended"]);
      i += 2;
      continue;
    }
    if (term === "no" && /^fees?$/.test(next)) {
      plan.compensation.push(["free"]);
      i++;
      continue;
    }
    if (
      ["not", "without", "except", "exclude"].includes(term) &&
      /^(paid|free|unpaid|remote|online|virtual|hybrid|onsite|stipend|fees?)$/.test(
        next,
      )
    ) {
      // We cannot safely interpret a negation from unstructured evidence.
      plan.invalid = true;
      continue;
    }
    if (term === "paid" || term === "unpaid" || term === "free") {
      plan.compensation.push([term]);
      continue;
    }
    if (/^stipend(ed|s)?$/.test(term)) {
      plan.compensation.push(["stipend", "stipended"]);
      continue;
    }
    if (
      term === "remote" ||
      term === "online" ||
      (term === "virtual" && next !== "reality")
    ) {
      plan.formats.push(["remote", "online", "virtual", "fully remote"]);
      continue;
    }
    if (term === "hybrid") {
      plan.formats.push(["hybrid"]);
      continue;
    }
    if (term === "onsite" || (term === "in" && next === "person")) {
      plan.formats.push([
        "in person",
        "in-person",
        "on site",
        "on-site",
        "onsite",
      ]);
      if (term === "in") i++;
      continue;
    }
    if (term === "in" && next) {
      if (next === "washington" && after === "dc") {
        plan.regions.push({ code: "dc", name: "district of columbia" });
        i += 2;
        continue;
      }
      const tail = tokens.slice(i + 1, i + 4).join(" ");
      const region = states.find(
        ({ code, name }) =>
          next === code || tail === name || tail.startsWith(name + " "),
      );
      if (region) {
        plan.regions.push(region);
        i += region.code === next ? 1 : region.name.split(" ").length;
        continue;
      }
    }
    if (
      stopWords.has(term) &&
      !(tokens.length === 1 && input === term.toUpperCase())
    )
      continue;
    const region = states.find(
      ({ code, name }) => code === term || name === term,
    );
    const alternatives = new Set([term, ...(aliases.get(term) ?? [])]);
    if (region) {
      alternatives.add(region.name.replaceAll(" ", " <-> "));
      alternatives.add(region.code);
    }
    if (term.length >= 5 && !medicalTerms.includes(term)) {
      const correction = medicalTerms.find((word) => oneEdit(word, term));
      if (correction) alternatives.add(correction);
    }
    if (
      i === tokens.length - 1 &&
      term.length >= 4 &&
      !region &&
      !medicalTerms.includes(term) &&
      !aliases.has(term) &&
      !/^\d+$/.test(term)
    ) {
      alternatives.add(term + ":*");
    }
    plan.terms.push("(" + [...alternatives].join(" | ") + ")");
  }
  plan.terms = Array.from(new Set(plan.terms));
  // Reject excessive complexity or punctuation-only input. Never truncate
  // structured conditions or turn an unusable query into "show everything".
  if (
    plan.terms.length > 16 ||
    !(
      plan.terms.length ||
      plan.gradeGroups.length ||
      plan.age != null ||
      plan.formats.length ||
      plan.compensation.length ||
      plan.regions.length
    )
  ) {
    plan.invalid = true;
  }
  return plan;
}

const nameProbeLimit = 32;
const hostMatches = (term: Prisma.Sql) => Prisma.sql`
  SELECT host.id FROM "PartnerOrganization" host
  WHERE host."verificationStatus" = 'VERIFIED' AND NOT host."isSystemPlaceholder"
    AND to_tsvector('pg_catalog.english', host.name) @@ to_tsquery('pg_catalog.english', ${term})`;

// PostgreSQL cannot push a broad OR between documents from different tables
// into a single GIN scan. Probe the indexed, verified host names once per query.
// For popular words, use a hashable subquery rather than returning all IDs.
export async function matchingHostIds(plan: SearchPlan) {
  if (plan.invalid || !plan.terms.length) return new Map<string, string[]>();
  const result = await prisma.$queryRaw<Array<{ term: string; ids: string[] }>>`
    SELECT t.term, ARRAY(${hostMatches(Prisma.sql`t.term`)} LIMIT ${nameProbeLimit + 1}) AS ids
    FROM unnest(ARRAY[${Prisma.join(plan.terms)}]::text[]) t(term)`;
  return new Map(result.map(({ term, ids }) => [term, ids]));
}

function lexicalSql(terms: string[]) {
  return Prisma.sql`o."directorySearch" @@ to_tsquery('pg_catalog.english', ${terms.join(" & ")})`;
}

export function searchSql(plan: SearchPlan, hosts?: Map<string, string[]>) {
  if (plan.invalid) return Prisma.sql`FALSE`;
  const clauses: Prisma.Sql[] = [];
  if (plan.age != null) {
    clauses.push(Prisma.sql`(o."minimumAge" IS NOT NULL OR o."maximumAge" IS NOT NULL)
      AND (o."minimumAge" IS NULL OR o."minimumAge" <= ${plan.age})
      AND (o."maximumAge" IS NULL OR o."maximumAge" >= ${plan.age})`);
  }
  for (const levels of plan.gradeGroups) {
    clauses.push(
      Prisma.sql`o."acceptedGradeLevels" && ARRAY[${Prisma.join(levels)}]::"GradeLevelCode"[]`,
    );
  }
  for (const statuses of plan.compensation) {
    clauses.push(
      Prisma.sql`lower(btrim(o."paidStatus")) IN (${Prisma.join(statuses)})`,
    );
  }
  for (const formats of plan.formats) {
    clauses.push(
      Prisma.sql`lower(btrim(o."remoteType")) IN (${Prisma.join(formats)})`,
    );
  }
  for (const region of plan.regions) {
    clauses.push(
      Prisma.sql`lower(btrim(o.state)) IN (${region.code}, ${region.name})`,
    );
  }
  const documentOnly: string[] = [];
  for (const term of plan.terms) {
    const ids = hosts?.get(term);
    if (ids?.length === 0) {
      documentOnly.push(term);
      continue;
    }
    const matches =
      ids && ids.length <= nameProbeLimit
        ? Prisma.join(ids)
        : hostMatches(Prisma.sql`${term}`);
    clauses.push(
      Prisma.sql`(${lexicalSql([term])} OR o."organizationId" IN (${matches}))`,
    );
  }
  if (documentOnly.length) clauses.push(lexicalSql(documentOnly));
  return clauses.length ? Prisma.join(clauses, " AND ") : Prisma.sql`TRUE`;
}

export function directoryRankSql(q?: string) {
  const { terms, invalid } = parseDirectorySearch(q ?? "");
  if (invalid || !terms.length) return Prisma.sql`0.0::real`;
  const query = terms.join(" | ");
  return Prisma.sql`ts_rank(o."directorySearch", to_tsquery('pg_catalog.english', ${query})) +
    CASE WHEN strpos(lower(org.name), lower(${q?.trim().slice(0, 120)})) > 0 THEN 0.6 ELSE 0 END`;
}
