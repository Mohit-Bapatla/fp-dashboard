// Generated from FP's private review build 8c7f47e. Only the selected view and its dependencies are included.
// Lucide icons licensed under ISC. See https://lucide.dev/license

function lf(e) {
  switch (e) {
    case "STUDENT":
      return "/dashboard/student";
    case "PARTNER":
      return "/dashboard/partner";
    case "ADMIN":
      return "/dashboard/admin";
    default:
      return "/dashboard";
  }
}
var aM = ["OPEN", "OPENING_SOON", "ROLLING"];
var oM = ["OPEN", "ROLLING"];
function E0(e, t) {
  return e.includes(t);
}
function rM(e, t = new Date()) {
  return (
    e.status === "PUBLISHED" &&
    e.verificationStatus === "VERIFIED" &&
    E0(aM, e.availabilityStatus) &&
    (!e.deadline || e.deadline.getTime() >= t.getTime())
  );
}
function T0(e, t = new Date()) {
  return (
    rM(e, t) &&
    E0(oM, e.availabilityStatus) &&
    (!e.opensAt || e.opensAt.getTime() <= t.getTime())
  );
}
function nM(e) {
  let t = e.split(".").map(Number);
  if (t.length !== 4 || t.some((r) => !Number.isInteger(r))) return !1;
  let [a, o] = t;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && o === 254) ||
    (a === 172 && o >= 16 && o <= 31) ||
    (a === 192 && o === 168) ||
    a >= 224
  );
}
function iM(e) {
  let t = e.replace(/^\[|\]$/g, "");
  if (nM(t)) return !0;
  if (!t.includes(":")) return !1;
  if (t.includes("%")) return !0;
  let a = Number.parseInt(t.split(":", 1)[0], 16);
  if (!Number.isInteger(a) || a < 8192 || a > 16383) return !0;
  let o = t.toLowerCase();
  return o === "2001:db8" || o.startsWith("2001:db8:");
}
function sM(e) {
  if (!e) return null;
  try {
    let t = new URL(e),
      a = t.hostname.toLowerCase(),
      o =
        a === "localhost" ||
        a.endsWith(".localhost") ||
        a.endsWith(".local") ||
        a === "[::1]" ||
        a === "::1";
    return (t.protocol !== "https:" && t.protocol !== "http:") ||
      !a ||
      t.username ||
      t.password ||
      o ||
      iM(a)
      ? null
      : t;
  } catch {
    return null;
  }
}
function Yu(e) {
  return !!sM(e);
}
function di(e) {
  return {
    HS_9: "9th grade",
    HS_10: "10th grade",
    HS_11: "11th grade",
    HS_12: "12th grade",
    COLLEGE_1: "College freshman",
    COLLEGE_2: "College sophomore",
    COLLEGE_3: "College junior",
    COLLEGE_4: "College senior",
    GRADUATE: "Graduate student",
    MEDICAL: "Medical student",
    GAP_YEAR_POST_BACC: "Gap year / post-baccalaureate",
  }[e];
}
function P0(e, t) {
  return e === "EXTERNAL_PUBLIC" ? "EXTERNAL_PORTAL" : t;
}
function z0(e) {
  return e
    ? new Intl.DateTimeFormat("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(e)
    : null;
}
function F0(e) {
  return P0(e.relationshipType, e.applicationMethod);
}
function q0(e, t) {
  let a = `/dashboard/student/opportunities/${e}`;
  return t
    ? t === "STUDENT"
      ? { href: a, kind: "save", label: "Save in dashboard" }
      : { href: lf(t), kind: "dashboard", label: "Open your dashboard" }
    : {
        href: `/sign-in?redirect_url=${encodeURIComponent(a)}`,
        kind: "sign-in",
        label: "Sign in to save",
      };
}
var H0 = (e) => z0(e);
function pM(e) {
  let t = e.map(di),
    a = new Set(e),
    o = t.join(", ");
  for (let [r, n] of [
    [["HS_9", "HS_10", "HS_11", "HS_12"], "High school"],
    [["COLLEGE_1", "COLLEGE_2", "COLLEGE_3", "COLLEGE_4"], "College"],
  ])
    if (r.every((s) => a.has(s))) {
      let s = r.map(di);
      o = o.replace(s.join(", "), n);
    }
  return o
    .replace("Graduate student", "Graduate")
    .replace("Medical student", "Medical")
    .replace("Gap year / post-baccalaureate", "Gap year / post-bacc");
}
function _0(e, t, a = null) {
  let o = F0(e),
    r = [
      e.minimumAge != null ? String(e.minimumAge) : "",
      e.maximumAge != null ? String(e.maximumAge) : "",
    ],
    n = r[0]
      ? r[0] + (r[1] ? "\u2013" + r[1] : "+")
      : r[1]
        ? "Up to " + r[1]
        : "",
    s = pM(e.acceptedGradeLevels),
    u = e.acceptedGradeLevels.map(di).join(", "),
    c = e.isRolling || e.availabilityStatus === "ROLLING",
    d = e.availabilityStatus === "OPENING_SOON",
    p = e.title,
    f = e.location || [e.city, e.state, e.country].filter(Boolean).join(", "),
    g = e.remoteType ?? "",
    m =
      e.officialSourceUrl && Yu(e.officialSourceUrl) ? e.officialSourceUrl : "",
    S =
      o === "FP_INTERNAL" && T0(e)
        ? "/dashboard/student/opportunities/" + e.id + "/apply"
        : "",
    L =
      S &&
      (t === "STUDENT"
        ? S
        : t === null
          ? "/sign-in?redirect_url=" + encodeURIComponent(S)
          : ""),
    y =
      e.officialApplicationUrl && Yu(e.officialApplicationUrl)
        ? e.officialApplicationUrl
        : m,
    h = o === "EXTERNAL_PORTAL" && Yu(y) && /^https:\/\//i.test(y);
  return {
    id: e.id,
    title: p,
    org: e.organization.name,
    kind: e.type,
    summary: e.shortDescription || e.description || "",
    description: e.description || "",
    eligibility: e.eligibilityRequirements ?? "",
    education: u,
    grades: e.acceptedGradeLevels,
    shortLevels: s,
    ages: n,
    place: f,
    format: g,
    compensation: e.paidStatus || "",
    specialty: e.specialty || "",
    availability: e.availabilityStatus,
    method: o,
    verified: e.verificationStatus === "VERIFIED",
    reviewed: H0(e.lastVerifiedAt),
    reviewedTime: e.lastVerifiedAt?.getTime() ?? 0,
    due: e.deadline?.getTime() ?? null,
    rolling: c,
    opens: d,
    when: c
      ? "Rolling"
      : H0(e.deadline) || (d ? "Opening soon" : "Check with host"),
    action: q0(e.id, t),
    external: h ? y : "",
    source: m,
    instructions: e.applicationInstructions || "",
    applyLabel: d
      ? "Check host dates"
      : h
        ? e.officialApplicationUrl && e.officialApplicationUrl === y
          ? "Apply on host site"
          : "How to apply"
        : o === "FP_INTERNAL"
          ? L
            ? t
              ? "Apply through FP"
              : "Sign in to apply"
            : "View requirements"
          : o === "FP_REFERRAL"
            ? "FP introduction"
            : "View instructions",
    fpAction: L,
    match: a?.category ?? null,
  };
}
export { _0 as toListing };
