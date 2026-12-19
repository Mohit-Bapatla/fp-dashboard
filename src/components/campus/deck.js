// Generated from FP's private review build 8c7f47e. Only the selected view and its dependencies are included.
// Lucide icons licensed under ISC. See https://lucide.dev/license
import * as React from "react";
import * as P from "react/jsx-runtime";
import Link from "next/link";
import * as ReactDOM from "react-dom";

const B = Link;
import { ArrowDownWideNarrow as Jr } from "lucide-react";
import { ArrowLeft as bu } from "lucide-react";
import { ArrowRight as ge } from "lucide-react";
import { BadgeCheck as Ma } from "lucide-react";
import { BookOpenCheck as en } from "lucide-react";
import { BookOpen as Ft } from "lucide-react";
import { BookmarkCheck as xu } from "lucide-react";
import { Bookmark as gt } from "lucide-react";
import { CalendarDays as ot } from "lucide-react";
import { Check as rt } from "lucide-react";
import { ChevronDown as $a } from "lucide-react";
import { ChevronLeft as Jn } from "lucide-react";
import { ChevronRight as $n } from "lucide-react";
import { ExternalLink as aa } from "lucide-react";
import { GalleryHorizontalEnd as lr } from "lucide-react";
import { GraduationCap as qt } from "lucide-react";
import { LayoutGrid as Tu } from "lucide-react";
import { LibraryBig as Ts } from "lucide-react";
import { MapPin as eo } from "lucide-react";
import { RotateCcw as ii } from "lucide-react";
import { SearchX as Bs } from "lucide-react";
import { Search as Oa } from "lucide-react";
import { SlidersHorizontal as si } from "lucide-react";
import { Undo2 as Vu } from "lucide-react";
import { X as nt } from "lucide-react";

const i = P.jsx;
const l = P.jsxs;
function ye(e) {
  return i("img", { ...e, alt: e.alt ?? "" });
}
var Yg = [
  "HS_9",
  "HS_10",
  "HS_11",
  "HS_12",
  "COLLEGE_1",
  "COLLEGE_2",
  "COLLEGE_3",
  "COLLEGE_4",
  "GRADUATE",
  "MEDICAL",
  "GAP_YEAR_POST_BACC",
];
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
var fM = {
  STRONG_MATCH: "Strong Match",
  POSSIBLE_MATCH: "Possible Match",
  NOT_ELIGIBLE: "Not Eligible",
};
function jg({ category: e }) {
  return i("span", {
    className: `rounded-full border px-2.5 py-1 text-xs font-semibold ${e === "STRONG_MATCH" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : e === "NOT_ELIGIBLE" ? "border-red-200 bg-red-50 text-red-700" : "border-amber-200 bg-amber-50 text-amber-800"}`,
    children: fM[e],
  });
}
function B0(e) {
  return e
    .toLowerCase()
    .split("_")
    .map((t) => t.charAt(0).toUpperCase() + t.slice(1))
    .join(" ");
}
var Ba = {
  q: "",
  type: "",
  sort: "newest",
  grade: "",
  location: "",
  remoteType: "",
  paidStatus: "",
  availabilityStatus: "",
  applicationMethod: "",
  specialty: "",
  deadline: "",
  eligibility: "",
};
var U0 = [
  "RESEARCH",
  "VOLUNTEERING",
  "SHADOWING",
  "INTERNSHIP",
  "PROGRAM",
  "MENTORSHIP",
  "EVENT",
];
var Fs = (e) => B0(e);
function jt(e, t = 1) {
  let a = new URLSearchParams();
  for (let [o, r] of Object.entries(e))
    r && !(o === "sort" && r === "newest") && a.set(o, r);
  return (t > 1 && a.set("page", String(t)), a);
}
function mM(e, t, a) {
  let o = [
    e.title,
    e.org,
    e.kind,
    e.summary,
    e.description,
    e.place,
    e.format,
    e.specialty,
    e.eligibility,
  ]
    .join(" ")
    .toLowerCase();
  if (
    (t.q && !o.includes(t.q.toLowerCase().trim())) ||
    (t.type && t.type !== e.kind) ||
    (t.location && t.location !== e.place) ||
    (t.paidStatus && t.paidStatus !== e.compensation) ||
    (t.remoteType && t.remoteType !== e.format) ||
    (t.specialty && t.specialty !== e.specialty) ||
    (t.applicationMethod && t.applicationMethod !== e.method) ||
    (t.availabilityStatus && t.availabilityStatus !== e.availability) ||
    (t.grade && !e.grades.some((r) => r === t.grade))
  )
    return !1;
  if (t.deadline === "rolling") return e.rolling;
  if (t.deadline) {
    let r = parseInt(t.deadline, 10);
    if (e.due === null || e.due < a || e.due >= a + (r + 1) * 864e5) return !1;
  }
  return !0;
}
function To(e, t, a) {
  let o = e.filter((r) => mM(r, t, a));
  return (
    t.sort === "deadline" &&
      o.sort(
        (r, n) =>
          (r.due ?? Number.MAX_SAFE_INTEGER) -
          (n.due ?? Number.MAX_SAFE_INTEGER),
      ),
    t.sort === "recently-verified" &&
      o.sort((r, n) => n.reviewedTime - r.reviewedTime),
    t.sort === "type" &&
      o.sort(
        (r, n) =>
          r.kind.localeCompare(n.kind) || r.title.localeCompare(n.title),
      ),
    o
  );
}
var G0 = (e) =>
  [e.ages, e.shortLevels].filter(Boolean).join(" \xB7 ") ||
  "Check requirements";
var V0 = (e) =>
  [e.place, e.format]
    .filter((t, a, o) => t && o.indexOf(t) === a)
    .join(" \xB7 ") || "Confirm location";
var ju = (e) => e.kind.toLowerCase();
var X0 = (e) => "/model/guide/" + ju(e) + ".webp";
function _t({ name: e = "atlas", className: t = "" }) {
  let a = {
      cardfile: [880, 581, 440],
      arrival: [1248, 832, 600],
      shelf: [830, 245, 425],
      atlas: [1500, 555, 730],
      gateway: [960, 1440, 556],
      labhouse: [830, 302, 425],
      registry: [830, 332, 425],
    }[e],
    o = "/model/guide/" + e;
  return i(ye, {
    alt: "",
    className: t,
    width: a[0],
    height: a[1],
    src: o + ".webp",
    srcSet: o + "-sm.webp " + a[2] + "w, " + o + ".webp " + a[0] + "w",
    sizes:
      e === "cardfile"
        ? "(min-width:1200px) 380px,300px"
        : e === "arrival"
          ? "(max-width:800px) 90vw, (max-width:1300px) 51vw, 680px"
          : e === "shelf" || e === "atlas"
            ? "(max-width:680px) 96vw, (max-width:1200px) 53vw, 680px"
            : e === "gateway"
              ? "(max-width:620px) 95vw, 490px"
              : "(max-width:600px) 44vw, 340px",
    fetchPriority:
      e === "arrival" || e === "atlas" || e === "gateway" ? "high" : "auto",
    decoding: "async",
  });
}
function qs({ item: e }) {
  return i(ye, {
    src: X0(e),
    alt: "",
    width: 196,
    height: 177,
    className: "fg-thumb",
    loading: "lazy",
    decoding: "async",
  });
}
const mo = React;
var Hs = {
  type: "Opportunity type",
  grade: "Education level",
  deadline: "Deadline",
  location: "Location",
  remoteType: "Format",
  paidStatus: "Compensation",
  availabilityStatus: "Availability",
  applicationMethod: "Application method",
  specialty: "Specialty",
  eligibility: "My eligibility check",
  sort: "Sort by",
};
var gf = (e) => e.map((t) => [t, t]);
var hM = (e) => e.replace(/_/g, " ");
function W0(e, t, a) {
  return {
    type: U0.map((o) => [o, Fs(o)]),
    grade: Yg.map((o) => [o, di(o)]),
    deadline: [
      ["30-days", "Next 30 days"],
      ["60-days", "Next 60 days"],
      ["90-days", "Next 90 days"],
      ["rolling", "Rolling applications"],
    ],
    paidStatus: gf(e.paidStatuses),
    location: gf(e.locations),
    remoteType: gf(e.remoteTypes),
    specialty: gf(e.specialties),
    availabilityStatus: [
      ["OPEN", "Open"],
      ["OPENING_SOON", "Opening soon"],
      ["ROLLING", "Rolling"],
    ],
    applicationMethod: [
      ["EXTERNAL_PORTAL", "External application"],
      ["FP_INTERNAL", "Apply through FP"],
      ["FP_REFERRAL", "FP introduction"],
    ],
    eligibility: [
      ["STRONG_MATCH", "Strong match"],
      ["POSSIBLE_MATCH", "Possible match"],
      ["NOT_ELIGIBLE", "May not qualify"],
    ],
    sort: [
      ["newest", t ? "Recently saved" : a ? "Directory order" : "Newest"],
      ["deadline", "Earliest deadline"],
      ...(t ? [["type", "Opportunity type"]] : []),
      ["recently-verified", "Recently verified"],
    ],
  };
}
function Mo({
  label: e,
  value: t,
  values: a,
  onChange: o,
  icon: r,
  short: n,
  all: s,
  cls: u = "",
  searchable: c = !0,
  showValue: d = !1,
}) {
  let p = (0, mo.useRef)(null),
    f = (0, mo.useRef)(null),
    g = (0, mo.useId)(),
    m = a.find((x) => x[0] === t)?.[1],
    [v, S] = (0, mo.useState)(""),
    L = a.filter(([, x]) =>
      x.toLocaleLowerCase().includes(v.trim().toLocaleLowerCase()),
    ),
    y = s ? [["", s], ...L] : L;
  function h() {
    let x = p.current,
      C = f.current;
    if (!x || !C) return;
    let E = C.getBoundingClientRect();
    x.showModal();
    let R = x.getBoundingClientRect();
    if (window.innerWidth > 700) {
      let I = Math.min(window.innerWidth - R.width - 15, Math.max(15, E.left)),
        D =
          E.bottom + 8 + R.height <= innerHeight - 12
            ? E.bottom + 8
            : E.top - R.height - 8 >= 10
              ? E.top - R.height - 8
              : Math.max(12, (innerHeight - R.height) / 2);
      ((x.style.left = I + "px"), (x.style.top = D + "px"));
    } else ((x.style.left = ""), (x.style.top = ""));
    let w =
      x.querySelector("input") ||
      x.querySelector('[aria-checked="true"]') ||
      x.querySelector('[role="radio"]');
    (w?.focus({ preventScroll: !0 }),
      w?.scrollIntoView({ block: "nearest", behavior: "instant" }));
  }
  function b(x) {
    if (
      ![
        "ArrowDown",
        "ArrowUp",
        "Home",
        "End",
        "ArrowLeft",
        "ArrowRight",
      ].includes(x.key) ||
      (x.target.tagName === "INPUT" && x.key !== "ArrowDown")
    )
      return;
    let C = Array.from(p.current.querySelectorAll("[role=radio]")),
      E = C.indexOf(document.activeElement),
      R =
        x.key === "Home"
          ? 0
          : x.key === "End"
            ? C.length - 1
            : x.key === "ArrowUp" || x.key === "ArrowLeft"
              ? E - 1
              : E + 1;
    (x.preventDefault(), C[(R + C.length) % C.length]?.focus());
  }
  return l("div", {
    className: "fg-pick " + u,
    children: [
      l("button", {
        className: "fg-field",
        type: "button",
        "aria-haspopup": "dialog",
        "aria-controls": g,
        "aria-label": e + ", " + (m || s || "All"),
        ref: f,
        "data-filled": !!t && !!s,
        onClick: h,
        children: [
          r,
          i("span", { children: d ? m || s || n || e : n || e }),
          i($a, { size: 16, "aria-hidden": !0 }),
        ],
      }),
      i("dialog", {
        id: g,
        "aria-labelledby": g + "-label",
        className: "fg-options",
        ref: p,
        onClose: () => S(""),
        onClick: (x) => {
          x.target === x.currentTarget && p.current?.close();
        },
        onKeyDown: b,
        children: l("div", {
          children: [
            l("div", {
              className: "fg-modal-head",
              children: [
                i("h3", { id: g + "-label", children: e }),
                i("button", {
                  type: "button",
                  className: "fg-icon",
                  "aria-label": "Close " + e,
                  onClick: () => p.current?.close(),
                  children: i(nt, { size: 19, "aria-hidden": !0 }),
                }),
              ],
            }),
            c &&
              a.length >= 10 &&
              i("input", {
                type: "search",
                value: v,
                className: "fg-input",
                placeholder: "Find " + e.toLowerCase(),
                "aria-label": "Search " + e.toLowerCase(),
                onKeyDown: (x) => {
                  x.key === "Enter" && x.preventDefault();
                },
                onChange: (x) => S(x.target.value),
              }),
            l("div", {
              className: "fg-option-list",
              role: "radiogroup",
              "aria-label": e,
              children: [
                y.map(([x, C], E) =>
                  l(
                    "button",
                    {
                      type: "button",
                      role: "radio",
                      "aria-checked": t === x,
                      tabIndex:
                        t === x || (!y.some(([R]) => R === t) && E === 0)
                          ? 0
                          : -1,
                      onClick: () => {
                        (p.current?.close(), o(x));
                      },
                      children: [
                        i("span", { children: C }),
                        x === t && i(rt, { size: 18, "aria-hidden": !0 }),
                      ],
                    },
                    x,
                  ),
                ),
                !L.length &&
                  i("p", {
                    className: "fg-note",
                    children: "No matching options.",
                  }),
              ],
            }),
          ],
        }),
      }),
    ],
  });
}
function Y0({ filters: e, options: t, saved: a, snapshot: o, update: r }) {
  return i(Mo, {
    label: "Sort by",
    showValue: !0,
    value: e.sort,
    values: W0(t, !!a, !!o).sort,
    icon: i(Jr, { size: 17, "aria-hidden": !0 }),
    onChange: (n) => r({ ...e, sort: n }),
    cls: "fg-sort",
  });
}
function Zg({
  filters: e,
  options: t,
  eligibility: a,
  update: o,
  saved: r = !1,
  snapshot: n = !1,
  count: s,
  compact: u = !1,
}) {
  let c = (0, mo.useRef)(null),
    d = (0, mo.useId)(),
    p = (0, mo.useRef)(null),
    [f, g] = (0, mo.useState)(e),
    m = W0(t, r, n),
    v = Object.keys(e).filter((b) => e[b] && b !== "sort");
  function S(b) {
    return b === "q"
      ? "\u201C" + e.q + "\u201D"
      : m[b].find(([x]) => x === e[b])?.[1] || hM(e[b]);
  }
  let L = Object.keys(Hs).filter(
      (b) =>
        (b !== "eligibility" || a) && (b !== "specialty" || m.specialty.length),
    ),
    y = () => ({ ...e, q: p.current?.value.trim().slice(0, 120) ?? e.q });
  function h(b, x, C) {
    return i(Mo, {
      label: Hs[b],
      value: e[b],
      short: C,
      all: "Any",
      values: m[b],
      onChange: (E) => o({ ...y(), [b]: E }),
      icon: x,
      cls: "fg-quick fg-quick-" + b,
    });
  }
  return l(P.Fragment, {
    children: [
      i("span", {
        className: "sr-only",
        id: d + "-hint",
        children: "Search by title, host organization, or keyword.",
      }),
      l("form", {
        className: u ? "fg-compact-find" : "fg-find",
        action: "/opportunities",
        method: "get",
        role: "search",
        "aria-label": "Opportunity filters",
        onSubmit: (b) => {
          (b.preventDefault(), o(y()));
        },
        children: [
          l("div", {
            className: u ? "fg-open-search" : "fg-tools",
            children: [
              u &&
                l(P.Fragment, {
                  children: [
                    h("type", i(Ts, { size: 17, "aria-hidden": !0 }), "Type"),
                    h(
                      "deadline",
                      i(ot, { size: 17, "aria-hidden": !0 }),
                      "Deadline",
                    ),
                  ],
                }),
              !u &&
                l(P.Fragment, {
                  children: [
                    l("label", {
                      className: "fg-search",
                      children: [
                        i(Oa, { size: 21, "aria-hidden": !0 }),
                        i("span", {
                          className: "sr-only",
                          children: "Search opportunities",
                        }),
                        i(
                          "input",
                          {
                            type: "search",
                            "aria-describedby": d + "-hint",
                            name: "q",
                            ref: p,
                            defaultValue: e.q,
                            placeholder: "Search by role or host",
                            maxLength: 120,
                            autoComplete: "off",
                          },
                          e.q,
                        ),
                      ],
                    }),
                    h("type", i(Ts, { size: 18, "aria-hidden": !0 }), "Type"),
                    h(
                      "grade",
                      i(qt, { size: 19, "aria-hidden": !0 }),
                      "Education",
                    ),
                    h("deadline", i(ot, { size: 17, "aria-hidden": !0 })),
                  ],
                }),
              l("button", {
                className: "fg-more fg-field",
                type: "button",
                "aria-controls": d,
                "aria-haspopup": "dialog",
                onClick: () => {
                  (g(y()), c.current?.showModal(), c.current?.scrollTo(0, 0));
                },
                children: [
                  i(si, { size: 18, "aria-hidden": !0 }),
                  i("span", { children: u ? "Filters" : "All filters" }),
                  v.length > 0 && i("b", { children: v.length }),
                ],
              }),
              !u &&
                l("button", {
                  type: "submit",
                  "aria-label": "Apply filters",
                  className: "fg-btn fg-primary fg-search-button",
                  children: [
                    i("span", { children: "Search" }),
                    i(Oa, { size: 19, "aria-hidden": !0 }),
                  ],
                }),
            ],
          }),
          !n &&
            i("noscript", {
              children: l("div", {
                className: "fg-fallback",
                children: [
                  L.map((b) =>
                    l(
                      "label",
                      {
                        children: [
                          Hs[b],
                          l("select", {
                            name: b,
                            defaultValue: e[b],
                            children: [
                              b !== "sort" &&
                                i("option", { value: "", children: "All" }),
                              m[b].map(([x, C]) =>
                                i("option", { value: x, children: C }, x),
                              ),
                            ],
                          }),
                        ],
                      },
                      b,
                    ),
                  ),
                  i("button", { type: "submit", children: "Apply filters" }),
                ],
              }),
            }),
        ],
      }),
      v.length > 0 &&
        l("div", {
          className: "fg-chips",
          role: "group",
          "aria-label": "Applied filters",
          children: [
            v.map((b) =>
              l(
                "button",
                {
                  type: "button",
                  onClick: () => o({ ...e, [b]: "" }),
                  "aria-label": "Remove " + S(b),
                  children: [
                    i("span", { children: S(b) }),
                    i(nt, { size: 15, "aria-hidden": !0 }),
                  ],
                },
                b,
              ),
            ),
            i("button", {
              className: "fg-text",
              type: "button",
              onClick: () => {
                (p.current && (p.current.value = ""), o(Ba));
              },
              children: "Clear all",
            }),
          ],
        }),
      i("dialog", {
        id: d,
        ref: c,
        "aria-labelledby": d + "-heading",
        className: "fg-drawer",
        onClick: (b) => {
          b.currentTarget === b.target && c.current?.close();
        },
        children: l("form", {
          method: "get",
          onSubmit: (b) => {
            (b.preventDefault(),
              p.current && (p.current.value = f.q),
              c.current?.close(),
              o(f));
          },
          children: [
            l("div", {
              className: "fg-modal-head",
              children: [
                i("h2", { id: d + "-heading", children: "All filters" }),
                i("button", {
                  type: "button",
                  "aria-label": "Close filters",
                  className: "fg-icon",
                  onClick: () => c.current?.close(),
                  children: i(nt, { size: 22, "aria-hidden": !0 }),
                }),
              ],
            }),
            l("div", {
              className: "fg-drawer-body",
              children: [
                l("label", {
                  children: [
                    i("span", { children: "Keyword" }),
                    i("input", {
                      className: "fg-input",
                      type: "search",
                      placeholder: "Title or host",
                      value: f.q,
                      maxLength: 120,
                      onChange: (b) => g({ ...f, q: b.target.value }),
                    }),
                  ],
                }),
                L.map((b) =>
                  m[b].length <= 5 && b !== "location"
                    ? l(
                        "fieldset",
                        {
                          children: [
                            i("legend", { children: Hs[b] }),
                            i("div", {
                              children: [
                                ...(b === "sort" ? [] : [["", "Any"]]),
                                ...m[b],
                              ].map(([x, C]) =>
                                i(
                                  "button",
                                  {
                                    "aria-pressed": f[b] === x,
                                    type: "button",
                                    onClick: () => g({ ...f, [b]: x }),
                                    children: C,
                                  },
                                  x,
                                ),
                              ),
                            }),
                          ],
                        },
                        b,
                      )
                    : l(
                        "div",
                        {
                          children: [
                            i("span", { children: Hs[b] }),
                            i(Mo, {
                              label: Hs[b],
                              value: f[b],
                              values: m[b],
                              all: "Any",
                              showValue: !0,
                              icon:
                                b === "location"
                                  ? i(eo, { size: 17, "aria-hidden": !0 })
                                  : void 0,
                              onChange: (x) => g({ ...f, [b]: x }),
                            }),
                          ],
                        },
                        b,
                      ),
                ),
                i("p", {
                  className: "fg-note",
                  children:
                    "Education levels reflect published requirements. Check the host\u2019s full criteria before applying.",
                }),
              ],
            }),
            l("div", {
              className: "fg-modal-actions",
              children: [
                i("button", {
                  className: "fg-text",
                  type: "button",
                  onClick: () => g(Ba),
                  children: "Reset filters",
                }),
                i("button", {
                  className: "fg-btn fg-primary",
                  type: "submit",
                  children: s
                    ? "Show " + s(f) + (s(f) === 1 ? " result" : " results")
                    : "Show results",
                }),
              ],
            }),
          ],
        }),
      }),
    ],
  });
}
const _s = React;
const Do = React;
function yf({ item: e, local: t }) {
  let a = t?.saved.includes(e.id);
  return t
    ? l("button", {
        className: "fg-btn fg-save",
        type: "button",
        "aria-pressed": a,
        onClick: () => t.toggle(e.id),
        children: [
          a
            ? i(xu, { size: 18, "aria-hidden": !0 })
            : i(gt, { size: 18, "aria-hidden": !0 }),
          a ? "Saved" : "Save",
        ],
      })
    : l("a", {
        tabIndex: 0,
        className: "fg-btn fg-primary",
        href: e.action.href,
        children: [
          i(gt, { size: 17, "aria-hidden": !0 }),
          e.action.kind === "sign-in"
            ? "Sign in to save"
            : e.action.kind === "save"
              ? "Save in dashboard"
              : e.action.label,
        ],
      });
}
function Qg({ item: e, href: t }) {
  return e.external
    ? l("a", {
        tabIndex: 0,
        className: "fg-btn fg-primary",
        href: e.external,
        target: "_blank",
        rel: "noopener noreferrer",
        children: [e.applyLabel, i(aa, { "aria-hidden": !0, size: 16 })],
      })
    : i("a", {
        tabIndex: 0,
        className: "fg-btn fg-primary",
        href: e.fpAction || t,
        children: e.opens ? "View requirements" : e.applyLabel,
      });
}
function gM({ item }) {
  return i(B, {
    className: "fg-btn fg-outline",
    href: "/dashboard/student/opportunities/" + item.id,
    children: "Application details",
  });
}
function Jg({ item: e, full: t = !1 }) {
  return l("dl", {
    className: "fg-facts",
    children: [
      l("div", {
        children: [
          l("dt", {
            children: [
              i(qt, { size: 17, "aria-hidden": !0 }),
              i("span", {
                className: "sr-only",
                children: "Education and age",
              }),
            ],
          }),
          i("dd", {
            children: t
              ? [e.ages, e.education].filter(Boolean).join(" \xB7 ") ||
                "Confirm eligibility with the host"
              : G0(e),
          }),
        ],
      }),
      l("div", {
        children: [
          l("dt", {
            children: [
              i(eo, { size: 16, "aria-hidden": !0 }),
              i("span", {
                className: "sr-only",
                children: "Location and format",
              }),
            ],
          }),
          i("dd", { children: V0(e) }),
        ],
      }),
      l("div", {
        children: [
          l("dt", {
            children: [
              i(ot, { size: 16, "aria-hidden": !0 }),
              i("span", { className: "sr-only", children: "Deadline" }),
            ],
          }),
          l("dd", {
            children: [
              e.due && !e.rolling ? "Due " : "",
              i("strong", { children: e.when }),
              e.opens && e.due ? " \xB7 Opening soon" : "",
            ],
          }),
        ],
      }),
    ],
  });
}
function $g({ item: e }) {
  return l(P.Fragment, {
    children: [
      i("h4", { children: "Who can apply" }),
      i("p", {
        children:
          e.eligibility ||
          "The host has not listed specific requirements. Check its current eligibility rules.",
      }),
      !!e.education &&
        l("p", {
          className: "fg-note",
          children: [
            i("b", { children: "Listed levels" }),
            " \xB7 ",
            e.education,
          ],
        }),
      l("p", {
        className: "fg-note fg-check",
        children: [
          i(Ma, { size: 16, "aria-hidden": !0 }),
          " ",
          e.verified ? "FP verified" : "Listing review",
          e.reviewed && " \xB7 " + e.reviewed,
        ],
      }),
    ],
  });
}
function ey({ local: e, item: t }) {
  return l("div", {
    className: "fg-manual",
    children: [
      l("p", {
        children: [
          t.opens
            ? "Check the opening date before applying."
            : "Apply with the host.",
          " ",
          "Only mark this listing after you\u2019ve submitted there. This updates your local tracker.",
        ],
      }),
      i(gM, { local: e, item: t }),
    ],
  });
}
function yM({ item: e, href: t }) {
  return l("div", {
    className: "fg-topline",
    children: [
      l("div", {
        children: [
          l("p", {
            className: "fg-category",
            children: [
              i("span", { children: Fs(e.kind) }),
              e.compensation &&
                !(
                  e.kind === "VOLUNTEERING" && e.compensation === "Volunteer"
                ) &&
                i("span", { children: e.compensation }),
            ],
          }),
          i("h3", {
            children: t ? i("a", { href: t, children: e.title }) : e.title,
          }),
        ],
      }),
      i(qs, { item: e }),
    ],
  });
}
function bf({ item: e, href: t }) {
  return l(P.Fragment, {
    children: [
      " ",
      i(yM, { item: e, href: t }),
      l("div", {
        className: "fg-body",
        children: [
          i("p", { className: "fg-host", children: e.org }),
          i("p", { className: "fg-blurb", children: e.summary }),
          e.match && i(jg, { category: e.match }),
        ],
      }),
      i(Jg, { item: e }),
    ],
  });
}
function vf({
  item: e,
  local: t,
  query: a,
  deckActions: o,
  expanded: r,
  setExpanded: n,
  index: s,
}) {
  let u = (0, Do.useRef)(null),
    c = (0, Do.useRef)(null),
    d = (0, Do.useRef)(null),
    [p, f] = (0, Do.useState)(""),
    g =
      (t?.account ? "/dashboard/student/opportunities/" : "/opportunities/") +
      e.id +
      (a ? "?" + a : ""),
    m = "more-" + e.id,
    v = !!o;
  ((0, Do.useLayoutEffect)(() => {
    if (!d.current || !c.current) return;
    let { x: L, y } = d.current;
    if (r) {
      if (!v) return;
      let h = () => {
        (window.scrollY !== y || window.scrollX !== L) &&
          window.scrollTo({ left: L, top: y, behavior: "instant" });
      };
      h();
      let b = requestAnimationFrame(h);
      return () => cancelAnimationFrame(b);
    }
    ((d.current = null),
      c.current.focus({ preventScroll: !0 }),
      window.scrollTo({ left: L, top: y, behavior: "instant" }));
  }, [r, v]),
    (0, Do.useEffect)(() => {
      if (!r) return;
      function L(y) {
        y.key === "Escape" &&
          !y.defaultPrevented &&
          !document.querySelector("dialog[open]") &&
          (y.preventDefault(), n(!1));
      }
      return (
        window.addEventListener("keydown", L),
        () => window.removeEventListener("keydown", L)
      );
    }, [r, n]));
  function S() {
    (r || (d.current = { x: window.scrollX, y: window.scrollY }),
      f(
        r
          ? "Listing summary"
          : "Requirements and application instructions open. " + e.eligibility,
      ),
      n(!r));
  }
  return i("article", {
    className: "fg-record",
    "data-id": e.id,
    "data-kind": ju(e),
    "data-open": r,
    ref: u,
    "aria-label": e.title,
    style: { animationDelay: Math.min(s, 5) * 24 + "ms" },
    children: l("div", {
      className: "fg-paper",
      children: [
        o
          ? i("div", {
              className: "fg-reading",
              children: i(bf, { item: e, href: g }),
            })
          : i(bf, { item: e, href: g }),
        l("div", {
          className: "fg-base",
          children: [
            l("div", {
              className: "fg-actions",
              children: [
                l("button", {
                  type: "button",
                  className: "fg-btn fg-outline fg-view",
                  "aria-expanded": r,
                  "aria-controls": m,
                  onClick: S,
                  ref: c,
                  children: [
                    i(Ft, { size: 17, "aria-hidden": !0 }),
                    r ? "Back" : "View details",
                  ],
                }),
                r
                  ? i(Qg, { item: e, href: g })
                  : o || i(yf, { local: t, item: e }),
              ],
            }),
            i("div", { className: "sr-only", role: "status", children: p }),
            i("div", {
              hidden: !r,
              className: "fg-extension",
              id: m,
              children:
                r &&
                l(P.Fragment, {
                  children: [
                    i($g, { item: e }),
                    l("div", {
                      className: "fg-detail-links",
                      children: [
                        i("a", {
                          tabIndex: 0,
                          className: "fg-text",
                          href: g,
                          children: "Full listing",
                        }),
                        i(yf, { local: t, item: e }),
                      ],
                    }),
                    t &&
                      !t.account &&
                      e.external &&
                      i(ey, { local: t, item: e }),
                  ],
                }),
            }),
          ],
        }),
      ],
    }),
  });
}
const za = React;
var Us = { x: 0, y: 0 };
var Sf = (e) => Math.min(106, Math.max(60, e * 0.215));
var Lf = (e, t) => Math.abs(e) > 1.45 * Math.abs(t);
var ty = (e, t) => e < 28 || e > t - 28;
function fi({ x: e, y: t }) {
  let a = Math.max(-8, Math.min(e * 0.034, 8)),
    o = Math.max(-18, Math.min(t * 0.14, 18));
  return "translate3d(" + e + "px," + o + "px,0) rotate(" + a + "deg)";
}
function Cf(e) {
  let t = 1 - e;
  return "translate3d(0," + t * 18 + "px,0) scale(" + (1 - t * 0.047) + ")";
}
function wf(e, t) {
  return Math.min(1, Math.abs(e) / Sf(t));
}
function j0(e, t) {
  let a = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? t : 1;
  return { x: -e.deltaX * a, y: e.deltaY * a };
}
var xf = class {
  constructor() {
    this.offset = 0;
    this.last = -1 / 0;
    this.fired = 0;
    this.blocked = !1;
    this.locked = !1;
    this.pending = 0;
    this.previous = 0;
    this.low = 1 / 0;
    this.candidate = 0;
    this.peak = 0;
    this.samples = 0;
    this.separated = !1;
    this.gapStart = !1;
    this.renewed = !1;
  }
  clearCandidate() {
    ((this.candidate = this.peak = this.samples = 0),
      (this.separated = this.renewed = this.gapStart = !1));
  }
  reset() {
    (this.clearCandidate(),
      (this.offset = this.pending = this.fired = this.previous = 0),
      (this.low = 1 / 0),
      (this.blocked = this.locked = !1),
      (this.last = -1 / 0));
  }
  stop(t) {
    (this.reset(), (this.blocked = !0), (this.last = t));
  }
  settle() {
    ((this.offset = this.pending = 0), (this.locked = !1));
  }
  resume(t, a) {
    let o = Math.abs(t),
      r = Math.sign(t) !== this.fired;
    this.candidate &&
      Math.sign(t) !== Math.sign(this.candidate) &&
      this.clearCandidate();
    let n = o > this.previous + Math.max(1.4, this.previous * 0.24),
      s = a >= 48;
    (a >= 115 || (s && this.samples > 0 && this.previous < 3 && n)) &&
      this.clearCandidate();
    let u = this.low <= 8 && o >= Math.max(3, this.low * 1.45);
    if (!this.candidate && (r || s || (u && n)))
      ((this.separated = s),
        (this.gapStart = a >= 70 && o < this.previous * 0.72),
        (this.renewed =
          s && o > this.previous * 1.65 && this.previous <= 12 && o >= 12),
        (this.peak = o));
    else if (!this.candidate) return 0;
    ((this.candidate += t), this.samples++);
    let c = this.peak;
    this.peak = Math.max(this.peak, o);
    let d = r && Math.abs(this.candidate) >= 16,
      p =
        this.samples >= 2 &&
        ((n &&
          o >= 5 &&
          o >= c &&
          (this.low <= 12 || this.renewed || this.gapStart)) ||
          (this.renewed && o >= c * 0.55) ||
          (this.separated &&
            (this.low <= 12 || this.gapStart) &&
            this.samples >= 3 &&
            o >= c * 0.97 &&
            o >= 2));
    if (d || p) {
      let f = this.candidate;
      return (this.clearCandidate(), (this.fired = 0), (this.low = 1 / 0), f);
    }
    return (
      !r && (o < c * 0.7 || this.samples >= 5) && this.clearCandidate(),
      0
    );
  }
  push({ x: t, y: a }, o, r) {
    let n = { consume: !1, offset: 0 };
    if (!Number.isFinite(t + a) || !(r > 0)) return n;
    let s = o - this.last;
    if ((s > (this.fired ? 310 : 200) && this.reset(), !Lf(t, a)))
      if (
        (this.locked || this.fired) &&
        Math.abs(a) <= Math.max(5, Math.abs(t) * 1.65)
      ) {
        if (((this.last = o), !t)) return { consume: !0, offset: this.offset };
      } else return (Math.abs(a) > 1.5 && this.stop(o), n);
    if (this.blocked) return ((this.last = o), n);
    if (this.fired) {
      this.last = o;
      let d = Math.abs(t);
      if (((t = this.resume(t, s)), (this.previous = d), !t))
        return ((this.low = Math.min(this.low, d)), { consume: !0, offset: 0 });
      this.locked = !0;
    }
    if (!this.locked) {
      if (((this.pending += t), (this.last = o), Math.abs(this.pending) < 1.5))
        return n;
      ((t = this.pending), (this.pending = 0), (this.locked = !0));
    }
    ((this.last = o), (this.offset += t));
    let u = Math.abs(this.offset);
    if (u < Sf(r)) return { consume: !0, offset: this.offset };
    ((this.fired = Math.sign(this.offset)),
      (this.low = this.previous = Math.abs(t)));
    let c = this.fired * Math.min(u, r * 0.41);
    return (
      (this.offset = 0),
      { consume: !0, offset: c, turn: this.fired > 0 ? "save" : "skip" }
    );
  }
};
function K0(e, t, a, o, r) {
  let n = r ? 0.037 : 0.066,
    s = e - a,
    u = t + n * s,
    c = Math.exp(-n * o);
  return { x: a + (s + u * o) * c, velocity: (t - n * u * o) * c };
}
const dn = React;
const Q0 = ReactDOM;
var Z0 = (e) =>
  e instanceof Element &&
  !!e.closest("a,button,input,label,summary,select,textarea,[contenteditable]");
var bM = "cubic-bezier(.17,.77,.25,1)";
function J0(e, t, a) {
  let o = (0, dn.useRef)(null),
    r = (0, dn.useRef)(null),
    n = (0, dn.useEffectEvent)((s) => a(s));
  return (
    (0, dn.useLayoutEffect)(() => {
      let s = o.current;
      if (!s) return;
      let u = s,
        c = matchMedia("(prefers-reduced-motion: reduce)"),
        d = new xf(),
        p = new Set(),
        f = null,
        g = Us,
        m = u.clientWidth,
        v = 0,
        S = 0,
        L = 0,
        y = 0,
        h = Us,
        b = 0,
        x = 0,
        C = null,
        E = u.querySelector(".fg-front"),
        R = u.querySelector(".fg-under"),
        w = () => !E || E.dataset.expanded === "true";
      function I(H, ne, W) {
        if (!H || c.matches || !H.animate) return;
        let ae = H.animate(ne, { duration: W, easing: bM });
        (p.add(ae),
          (ae.onfinish = ae.oncancel =
            () => {
              p.delete(ae);
            }));
      }
      function D() {
        for (let H of p) H.cancel();
        p.clear();
      }
      function k() {
        (v && cancelAnimationFrame(v),
          S && cancelAnimationFrame(S),
          (S = v = L = y = 0),
          (b = 0),
          (h = Us),
          (g = Us),
          E &&
            (E.style.removeProperty("transform"),
            E.style.removeProperty("--intent"),
            delete E.dataset.swipe),
          R?.style.removeProperty("transform"));
      }
      function A() {
        if (((v = 0), !E)) return;
        h = g;
        let H = wf(g.x, m),
          ne = g.x > 0,
          W = c.matches ? (H > 0.3 ? 1 : 0) : Math.min(1, H * 1.16);
        ((E.dataset.swipe = ne ? "right" : "left"),
          E.style.setProperty("--intent", String(W)),
          c.matches ||
            ((E.style.transform = fi(g)),
            R && (R.style.transform = Cf(H * 0.72))));
      }
      function T(H, ne) {
        ((g = { x: H, y: ne }), v || (v = requestAnimationFrame(A)));
      }
      function F() {
        ((f = null), d.settle(), D(), k(), (C = null));
      }
      function U() {
        let H = h,
          ne = wf(H.x, m);
        (F(),
          ne &&
            (I(E, [{ transform: fi(H) }, { transform: fi(Us) }], 185),
            I(R, [{ transform: Cf(ne * 0.72) }, { transform: Cf(0) }], 185)));
      }
      function _(H) {
        let ne = h,
          W = b;
        if ((F(), !(c.matches || !E?.animate)))
          return (
            (C = { progress: wf(ne.x, m) * 0.72, action: H }),
            { action: H, start: ne, width: m, serial: ++x, velocity: W }
          );
      }
      function Q(H) {
        let ne = C;
        (d.settle(),
          (C = null),
          (!H || ne === null) && D(),
          k(),
          (f = null),
          (E = u.querySelector(".fg-front")),
          (R = u.querySelector(".fg-under")),
          (m = u.clientWidth),
          H &&
            ne &&
            (I(
              E,
              [
                {
                  translate: "0 " + (1 - ne.progress) * 18 + "px",
                  scale: String(1 - (1 - ne.progress) * 0.047),
                },
                { translate: "0 0", scale: "1" },
              ],
              208,
            ),
            I(R, [{ opacity: 0 }, { opacity: 1 }], 190)));
      }
      r.current = { release: _, cancel: F, showNext: Q };
      function me(H) {
        if (!H.isPrimary || f) {
          U();
          return;
        }
        w() ||
          H.button !== 0 ||
          ty(H.clientX, innerWidth) ||
          Z0(H.target) ||
          (F(),
          (m = u.clientWidth),
          (f = {
            id: H.pointerId,
            origin: { x: H.clientX, y: H.clientY },
            dragging: !1,
          }));
      }
      function Pe(H) {
        if (!f || f.id !== H.pointerId) return;
        let ne = H.clientX - f.origin.x,
          W = H.clientY - f.origin.y;
        if (!f.dragging) {
          if (Math.hypot(ne, W) < 6) return;
          if (!Lf(ne, W)) {
            f = null;
            return;
          }
          if (((f.dragging = !0), u.hasPointerCapture(H.pointerId) === !1))
            try {
              u.setPointerCapture(H.pointerId);
            } catch {
              F();
              return;
            }
        }
        T(ne, W);
      }
      function G(H) {
        if (!f || f.id !== H.pointerId) return;
        let { origin: ne, dragging: W } = f;
        if (((f = null), !W)) return;
        let ae = H.clientX - ne.x,
          Re = H.clientY - ne.y;
        Math.abs(ae) >= Sf(m) && Lf(ae, Re)
          ? ((g = { x: ae, y: Re }), n(ae > 0 ? "save" : "skip"))
          : U();
      }
      function se(H) {
        H.pointerId === f?.id &&
          ((H.type === "lostpointercapture" && H.target !== u) ||
            (H.type === "pointerleave" && u.hasPointerCapture(H.pointerId)) ||
            U());
      }
      function ct(H) {
        if (H.touches.length > 1) {
          U();
          return;
        }
        H.type === "touchmove" &&
          f?.dragging &&
          H.cancelable &&
          H.preventDefault();
      }
      let ra = 0;
      function xa(H) {
        S = 0;
        let ne = Math.min(48, Math.max(1, H - ra));
        ra = H;
        let W = H - y > 194,
          ae = W ? 0 : L,
          Re = K0(g.x, b, ae, ne, W);
        b = Re.velocity;
        let dt = Math.abs(ae - Re.x) < 0.05 && Math.abs(b) < 0.009,
          he = dt ? ae : Re.x;
        if (W && dt) {
          F();
          return;
        }
        (he !== g.x && ((g = { x: he, y: 0 }), A()),
          (S = requestAnimationFrame(xa)));
      }
      function qe(H) {
        if (f || w() || H.defaultPrevented) return;
        let ne = performance.now();
        if (
          H.ctrlKey ||
          H.metaKey ||
          H.shiftKey ||
          H.altKey ||
          H.deltaZ ||
          ty(H.clientX, innerWidth)
        ) {
          S && U();
          return;
        }
        if (!S && Z0(H.target)) return;
        let W = d.push(j0(H, m), ne, m);
        if (!W.consume) {
          S && Math.abs(H.deltaY) > 1.5 && U();
          return;
        }
        if ((H.cancelable && H.preventDefault(), W.turn)) {
          let ae = W.turn;
          (0, Q0.flushSync)(() => n(ae));
          return;
        }
        (!S && !W.offset) ||
          (S || ((ra = ne - 12), (S = requestAnimationFrame(xa))),
          (L = W.offset),
          (y = ne));
      }
      function Ie() {
        (F(), d.reset());
      }
      function vt() {
        m !== u.clientWidth && (Ie(), (m = u.clientWidth));
      }
      let le = new AbortController(),
        J = le.signal;
      return (
        u.addEventListener("pointerdown", me, { signal: J }),
        u.addEventListener("pointermove", Pe, { signal: J }),
        u.addEventListener("pointerup", G, { signal: J }),
        u.addEventListener("pointerleave", se, { signal: J }),
        u.addEventListener("lostpointercapture", se, { signal: J }),
        u.addEventListener("pointercancel", se, { signal: J }),
        u.addEventListener("touchstart", ct, { passive: !0, signal: J }),
        u.addEventListener("touchmove", ct, { passive: !1, signal: J }),
        u.addEventListener("wheel", qe, { passive: !1, signal: J }),
        c.addEventListener("change", Ie, { signal: J }),
        window.addEventListener("blur", Ie, { signal: J }),
        window.addEventListener("resize", vt, { signal: J }),
        document.addEventListener("visibilitychange", Ie, { signal: J }),
        () => {
          (le.abort(), Ie(), (r.current = null));
        }
      );
    }, []),
    (0, dn.useLayoutEffect)(() => {
      r.current?.showNext(!t);
    }, [e, t]),
    { stack: o, drive: r }
  );
}
function $0({ already: e }) {
  return e
    ? l(P.Fragment, {
        children: [
          i(rt, { className: "fg-kept", size: 17, "aria-hidden": !0 }),
          " Keep saved",
        ],
      })
    : l(P.Fragment, {
        children: [i(gt, { size: 17, "aria-hidden": !0 }), " Save"],
      });
}
function eC() {
  return l(P.Fragment, {
    children: [
      l("span", {
        className: "fg-intent",
        "data-way": "right",
        "aria-hidden": !0,
        children: [
          i(gt, { size: 19, strokeWidth: 2.3, fill: "currentColor" }),
          "Save",
        ],
      }),
      l("span", {
        className: "fg-intent",
        "data-way": "left",
        "aria-hidden": !0,
        children: [i(nt, { size: 21, strokeWidth: 2.5 }), "Skip"],
      }),
    ],
  });
}
function tC({ item: e, already: t }) {
  return i("div", {
    className: "fg-copy",
    "data-kind": ju(e),
    children: l("div", {
      className: "fg-paper",
      children: [
        i("div", { className: "fg-reading", children: i(bf, { item: e }) }),
        i("div", {
          className: "fg-base",
          children: l("div", {
            className: "fg-actions",
            children: [
              l("span", {
                className: "fg-btn fg-view fg-outline",
                children: [
                  i(Ft, { size: 17, "aria-hidden": !0 }),
                  "View details",
                ],
              }),
              l("div", {
                className: "fg-swipe-buttons",
                children: [
                  l("span", {
                    className: "fg-btn fg-skip",
                    children: [i(nt, { size: 16, "aria-hidden": !0 }), "Skip"],
                  }),
                  i("span", {
                    className: "fg-btn fg-primary",
                    children: i($0, { already: t }),
                  }),
                ],
              }),
            ],
          }),
        }),
      ],
    }),
  });
}
function vM({ flight: e, end: t }) {
  let a = (0, za.useRef)(null);
  return (
    (0, za.useLayoutEffect)(() => {
      let o = a.current;
      if (!o) return;
      let { start: r, width: n, action: s, serial: u } = e,
        c = s === "save" ? 1 : -1,
        d = Math.max(n * 1.15, Math.abs(r.x) + n * 0.32),
        p = 290,
        f = Math.min(2.1, Math.max(0.06, (e.velocity * c * p) / (d - c * r.x))),
        g = matchMedia("(prefers-reduced-motion: reduce)"),
        m = o.animate(
          [
            { transform: fi(r), opacity: 1 },
            { transform: fi({ x: c * d, y: r.y - 65 }), opacity: 0 },
          ],
          {
            duration: p,
            easing: "cubic-bezier(.29," + 0.29 * f + ",.56,1)",
            fill: "forwards",
          },
        );
      m.playState !== "paused" &&
        document.timeline.currentTime !== null &&
        (m.startTime = document.timeline.currentTime);
      function v() {
        t(u);
      }
      return (
        (m.onfinish = v),
        g.addEventListener("change", v),
        () => {
          ((m.onfinish = null), m.cancel(), g.removeEventListener("change", v));
        }
      );
    }, [e, t]),
    l("div", {
      className: "fg-leaf fg-flight",
      "aria-hidden": !0,
      inert: !0,
      ref: a,
      "data-swipe": e.action === "save" ? "right" : "left",
      children: [i(tC, { ...e }), i(eC, {})],
    })
  );
}
function xM() {
  let e = (0, za.useRef)(null),
    t = (0, za.useRef)(-1 / 0);
  return (
    (0, za.useLayoutEffect)(() => {
      let a = document.createElement("div");
      return (
        (a.className = "fg-decision-wash"),
        a.setAttribute("aria-hidden", "true"),
        document.body.append(a),
        (e.current = a),
        () => {
          (a.remove(), (e.current = null));
        }
      );
    }, []),
    (a) => {
      let o = e.current;
      if (!o?.animate) return;
      let r = performance.now();
      r - t.current < 480 ||
        ((t.current = r),
        o.getAnimations().forEach((n) => n.cancel()),
        !matchMedia("(prefers-reduced-motion: reduce)").matches &&
          ((o.dataset.action = a),
          o.animate(
            [{ opacity: 0 }, { opacity: 0.115, offset: 0.24 }, { opacity: 0 }],
            { duration: 455, easing: "ease-out" },
          )));
    }
  );
}
function ay({ rows: e, local: t, control: a, query: o, selected: r, show: n }) {
  let s = xM(),
    { at: u, turns: c, run: d } = a,
    p = c.at(-1),
    f = e[u],
    g = e[u + 1],
    m = !!f && r === f.id,
    v = !!f && t.saved.includes(f.id),
    [S, L] = (0, za.useState)(""),
    [y, h] = (0, za.useState)([]),
    b = (0, za.useRef)(null),
    { stack: x, drive: C } = J0((f?.id || "done") + ":" + o, m || !f, w),
    E = (0, za.useCallback)(
      (k) => h((A) => A.filter((T) => T.serial !== k)),
      [],
    );
  function R() {
    b.current?.focus({ preventScroll: !0 });
  }
  function w(k) {
    if (!f || m) return;
    let A = C.current?.release(k);
    (s(k), A && h((F) => [...F, { ...A, item: f, already: v }]));
    let T = k === "save" && !v;
    (!g && b.current?.contains(document.activeElement) && R(),
      d(
        u + 1,
        [...c, { id: f.id, at: u, action: k, added: T }],
        T ? f.id : void 0,
      ),
      L(
        (k === "skip"
          ? v
            ? "Skipped. Still in Saved."
            : "Skipped."
          : T
            ? t.account
              ? "Saving\u2026"
              : "Saved."
            : "Kept in Saved.") +
          " " +
          f.title,
      ));
  }
  function I() {
    !p ||
      m ||
      (C.current?.cancel(),
      h([]),
      c.length === 1 && R(),
      d(p.at, c.slice(0, -1), void 0, p.added ? p.id : void 0),
      L("Undid " + p.action + ". " + e[p.at]?.title));
  }
  function D(k) {
    k.altKey ||
      k.ctrlKey ||
      k.metaKey ||
      k.shiftKey ||
      k.repeat ||
      m ||
      k.defaultPrevented ||
      (k.key === "ArrowLeft" ||
      k.key === "ArrowRight" ||
      k.key.toLowerCase() === "z"
        ? (k.preventDefault(),
          k.key === "ArrowLeft"
            ? w("skip")
            : k.key === "ArrowRight"
              ? w("save")
              : I())
        : k.key === "Escape" && C.current?.cancel());
  }
  return l("div", {
    className: "fg-deck",
    role: "group",
    "aria-label": "Opportunity deck",
    "aria-describedby": "deck-hint",
    tabIndex: 0,
    onKeyDown: D,
    ref: b,
    children: [
      l("div", {
        className: "fg-deck-meta",
        children: [
          i("span", {
            children: f
              ? "Card " + (u + 1) + " of " + e.length
              : "All " + e.length + " reviewed",
          }),
          i("progress", {
            max: e.length,
            value: u,
            "aria-label": "Reviewed opportunities",
          }),
          l("button", {
            className: "fg-text",
            type: "button",
            disabled: !p || m,
            "aria-keyshortcuts": "Z",
            onClick: I,
            children: [i(Vu, { size: 16, "aria-hidden": !0 }), "Undo"],
          }),
        ],
      }),
      l("div", {
        className: "fg-pile",
        "data-done": !f,
        "data-open": m,
        ref: x,
        children: [
          g &&
            !m &&
            i("div", {
              "aria-hidden": !0,
              inert: !0,
              className: "fg-leaf fg-under",
              children: i(tC, { item: g, already: t.saved.includes(g.id) }),
            }),
          f
            ? l("div", {
                className: "fg-leaf fg-front",
                "data-expanded": m,
                children: [
                  i(vf, {
                    item: f,
                    local: t,
                    query: o,
                    index: 0,
                    expanded: m,
                    setExpanded: (k) => n(k ? f.id : ""),
                    deckActions: l("div", {
                      className: "fg-swipe-buttons",
                      children: [
                        l("button", {
                          className: "fg-btn fg-skip",
                          type: "button",
                          "aria-keyshortcuts": "ArrowLeft",
                          onClick: () => w("skip"),
                          children: [
                            i(nt, { size: 16, "aria-hidden": !0 }),
                            "Skip",
                          ],
                        }),
                        i("button", {
                          className: "fg-btn fg-primary",
                          type: "button",
                          "aria-keyshortcuts": "ArrowRight",
                          onClick: () => w("save"),
                          children: i($0, { already: v }),
                        }),
                      ],
                    }),
                  }),
                  i(eC, {}),
                ],
              })
            : l("div", {
                className: "fg-empty",
                children: [
                  i("h3", { children: "You\u2019ve seen every match." }),
                  i("p", {
                    children:
                      "Review your shortlist or go through these results again.",
                  }),
                  i("a", {
                    className: "fg-btn fg-primary",
                    href: "/dashboard/student/saved",
                    children: "Open Saved",
                  }),
                  l("button", {
                    type: "button",
                    className: "fg-btn fg-outline",
                    onClick: () => {
                      (h([]),
                        R(),
                        d(0, []),
                        L("Deck restarted. Saved listings stay saved."));
                    },
                    children: [
                      i(ii, { size: 16, "aria-hidden": !0 }),
                      "Restart deck",
                    ],
                  }),
                ],
              }),
          y.map((k) => i(vM, { flight: k, end: E }, k.serial)),
        ],
      }),
      i("div", {
        className: "fg-foot",
        id: "deck-hint",
        children: f
          ? m
            ? i("p", {
                className: "fg-note",
                children: "Choose Back to continue swiping.",
              })
            : l(P.Fragment, {
                children: [
                  l("div", {
                    className: "fg-instruction",
                    children: [
                      l("span", {
                        children: [
                          i(bu, { size: 17, "aria-hidden": !0 }),
                          "Swipe to skip",
                        ],
                      }),
                      l("span", {
                        children: [
                          "Swipe to save",
                          i(ge, { size: 17, "aria-hidden": !0 }),
                        ],
                      }),
                    ],
                  }),
                  l("p", {
                    className: "fg-note",
                    children: [
                      l("span", {
                        className: "fg-keys",
                        children: [
                          "Use the arrow keys, buttons or two fingers on a trackpad. Press Z to undo.",
                          " ",
                        ],
                      }),
                      "Skipping keeps previous saves.",
                    ],
                  }),
                ],
              })
          : i("p", {
              className: "fg-note",
              children: "Restarting the deck keeps your saved opportunities.",
            }),
      }),
      l("p", {
        className: "fg-deck-say",
        role: "status",
        "aria-atomic": "true",
        children: [
          S,
          S &&
            i("span", {
              className: "sr-only",
              children: f
                ? " Now showing card " +
                  (u + 1) +
                  " of " +
                  e.length +
                  ". " +
                  f.title
                : " All opportunities reviewed.",
            }),
        ],
      }),
    ],
  });
}
var kf = (e, t) => {
  let a = jt(e, t).toString();
  return "/opportunities" + (a ? "?" + a : "");
};
var If = () => /^#listing-([a-zA-Z0-9-]{1,90})$/.exec(location.hash)?.[1] ?? "";
function SM() {
  let [e, t] = (0, _s.useState)("");
  (0, _s.useEffect)(() => {
    let o = () => t(If());
    return (
      o(),
      window.addEventListener("popstate", o),
      window.addEventListener("hashchange", o),
      () => {
        (window.removeEventListener("popstate", o),
          window.removeEventListener("hashchange", o));
      }
    );
  }, []);
  let a = (0, _s.useCallback)((o) => {
    if (!o && If() && history.state?.fgInline === If()) {
      history.back();
      return;
    }
    let r = location.pathname + location.search + (o ? "#listing-" + o : ""),
      n = o && !If() ? "pushState" : "replaceState";
    try {
      history[n]({ ...history.state, fgInline: o }, "", r);
    } catch {
      location.hash = o ? "listing-" + o : "";
    }
    t(o);
  }, []);
  return [e, a];
}
function oy({ saved: e, workspace: t, snapshot: a }) {
  return l("div", {
    className: "fg-banner",
    children: [
      i("div", { className: "fg-soil", "aria-hidden": "true" }),
      l("div", {
        className: "fg-width fg-hero",
        children: [
          l("div", {
            children: [
              l("p", {
                className: "fg-kicker",
                children: [
                  i(en, { size: 16, "aria-hidden": !0 }),
                  e ? "Your shortlist" : "Opportunity directory",
                ],
              }),
              i("h1", {
                children: e
                  ? l(P.Fragment, {
                      children: [
                        "Saved ",
                        i("em", { children: "opportunities." }),
                      ],
                    })
                  : l(P.Fragment, {
                      children: [
                        "Find your ",
                        i("em", { children: "next step." }),
                      ],
                    }),
              }),
              i("p", {
                className: "fg-lead",
                children: e
                  ? "Compare requirements and deadlines before you apply."
                  : t
                    ? "Save a few options, check the fit and apply with the host."
                    : "Explore healthcare experiences by interest, education and location.",
              }),
              a &&
                !t &&
                l("p", {
                  className: "fg-snapshot",
                  children: [
                    "Selected FP listings \xB7",
                    " ",
                    i("a", {
                      className: "fg-text",
                      href: "https://www.futurephysicians.org/opportunities",
                      target: "_blank",
                      rel: "noreferrer",
                      children: "Live directory",
                    }),
                  ],
                }),
            ],
          }),
          i("div", {
            className: "fg-book",
            children: i(_t, { name: e ? "shelf" : "atlas" }),
          }),
        ],
      }),
    ],
  });
}
function Nf({
  rows: e,
  filters: t,
  options: a,
  page: o,
  totalPages: r,
  totalCount: n,
  showEligibility: s = !1,
  isStudent: u = !1,
  hideSaved: c = !1,
  workspace: d = !1,
  saved: p = !1,
  local: f,
  onChange: g,
  onCount: m,
  view: v = "grid",
  setView: S,
  control: L,
  after: y,
}) {
  let [h, b] = SM(),
    x = Object.entries(t).some(([k, A]) => k !== "sort" && !!A),
    C = jt(t, o).toString(),
    E = (k, A = 1) => {
      (g ? g(k, A) : window.location.assign(kf(k, A)),
        g && window.dispatchEvent(new Event("hashchange")));
    },
    R = (k) => {
      if ((E(t, k), !g)) return;
      let A = document.getElementById("directory-results-heading");
      (A?.focus({ preventScroll: !0 }),
        A?.scrollIntoView({ behavior: "instant", block: "start" }));
    },
    w = Array.from({ length: r }, (k, A) => A + 1).filter(
      (k) => r <= 5 || k === 1 || k === r || Math.abs(k - o) <= 1,
    ),
    I = !!f && !f.account,
    D =
      u || I
        ? "/dashboard/student/saved"
        : "/sign-in?redirect_url=%2Fdashboard%2Fstudent%2Fsaved";
  return d && !p && v === "deck" && f && L
    ? i("div", {
        className: "fg fg-directory fg-notebook",
        children: l("div", {
          className: "fg-bookspread",
          children: [
            l("section", {
              className: "fg-bookend",
              "aria-labelledby": "deck-title",
              children: [
                l("h1", {
                  id: "deck-title",
                  children: ["Discover", i("em", { children: "." })],
                }),
                i(Zg, {
                  compact: !0,
                  filters: t,
                  options: a,
                  eligibility: !1,
                  snapshot: I,
                  update: (k) => E(k),
                  count: m,
                }),
                l("p", {
                  className: "fg-edition",
                  children: [
                    i(Ma, { size: 17, "aria-hidden": !0 }),
                    I
                      ? "FP listings \xB7 Dec 14, 2026 snapshot"
                      : n + " listings",
                  ],
                }),
              ],
            }),
            l("section", {
              className: "fg-board",
              "aria-label": "Review opportunities",
              children: [
                l("h2", {
                  className: "sr-only",
                  role: "status",
                  id: "directory-results-heading",
                  tabIndex: -1,
                  children: [n, " ", n === 1 ? "opportunity" : "opportunities"],
                }),
                e.length
                  ? i(ay, {
                      rows: e,
                      query: C,
                      local: f,
                      control: L,
                      selected: h,
                      show: b,
                    })
                  : l("div", {
                      className: "fg-empty",
                      children: [
                        i(Bs, { size: 36, "aria-hidden": !0 }),
                        i("h3", { children: "No matching opportunities." }),
                        i("p", {
                          children: "Try fewer filters or a different keyword.",
                        }),
                        i("button", {
                          className: "fg-btn fg-primary",
                          type: "button",
                          onClick: () => E(Ba),
                          children: "Reset filters",
                        }),
                      ],
                    }),
                l("noscript", {
                  children: [
                    "Swipe and save with JavaScript enabled, or",
                    " ",
                    i(B, {
                      href: "/opportunities",
                      children: "browse the directory",
                    }),
                    ".",
                  ],
                }),
              ],
            }),
          ],
        }),
      })
    : l("div", {
        className:
          "fg fg-directory" +
          (d ? " fg-inner-directory" : "") +
          (p ? " fg-shortlist" : ""),
        children: [
          i(oy, { saved: p, workspace: d, snapshot: I }),
          l("div", {
            className: "fg-width fg-results",
            children: [
              i(Zg, {
                filters: t,
                options: a,
                eligibility: s,
                saved: p,
                snapshot: I,
                update: (k) => E(k),
                count: m,
              }),
              l("section", {
                "aria-labelledby": "directory-results-heading",
                id: "directory-results",
                children: [
                  l("div", {
                    className: "fg-result-head",
                    children: [
                      l("div", {
                        children: [
                          l("h2", {
                            id: "directory-results-heading",
                            tabIndex: -1,
                            children: [
                              n,
                              " ",
                              !p &&
                                e.every((k) => k.verified) &&
                                i("span", {
                                  className: "sr-only",
                                  children: "verified ",
                                }),
                              p
                                ? "saved"
                                : n === 1
                                  ? "opportunity"
                                  : "opportunities",
                            ],
                          }),
                          I &&
                            !d &&
                            l("a", {
                              className: "fg-text fg-shortcut",
                              href: D,
                              children: [
                                i(gt, { size: 17, "aria-hidden": !0 }),
                                "Saved (",
                                f.saved.length,
                                ")",
                              ],
                            }),
                          !I &&
                            !c &&
                            l("a", {
                              className: "fg-text",
                              href: D,
                              children: [
                                i(gt, { size: 17, "aria-hidden": !0 }),
                                u
                                  ? "Saved listings"
                                  : "Sign in for saved listings",
                              ],
                            }),
                        ],
                      }),
                      l("div", {
                        className: "fg-switches",
                        children: [
                          i(Y0, {
                            filters: t,
                            saved: p,
                            snapshot: I,
                            options: a,
                            update: (k) => E(k),
                          }),
                          S &&
                            i("div", {
                              className: "fg-modes",
                              role: "group",
                              "aria-label": "Directory view",
                              children: ["grid", "deck"].map((k) =>
                                l(
                                  "button",
                                  {
                                    type: "button",
                                    "aria-pressed": v === k,
                                    onClick: () => {
                                      v !== k && S(k);
                                    },
                                    children: [
                                      k === "grid"
                                        ? i(Tu, { size: 17, "aria-hidden": !0 })
                                        : i(lr, {
                                            size: 18,
                                            "aria-hidden": !0,
                                          }),
                                      k === "grid" ? "Grid" : "Deck",
                                    ],
                                  },
                                  k,
                                ),
                              ),
                            }),
                        ],
                      }),
                    ],
                  }),
                  l("p", {
                    className: "sr-only",
                    role: "status",
                    children: [
                      n,
                      " ",
                      p ? "saved " : "",
                      n === 1 ? "opportunity" : "opportunities",
                      r > 1 ? ". Page " + o + " of " + r : "",
                    ],
                  }),
                  l("p", {
                    className: "fg-note fg-trust",
                    children: [
                      i(Ma, { size: 17, "aria-hidden": !0 }),
                      l("span", {
                        children: [
                          I
                            ? "Dec 14, 2026 snapshot. Saves stay local."
                            : s
                              ? "Match labels compare your profile with published requirements."
                              : "FP checks listings before publication.",
                          " ",
                          I ? null : "Hosts decide eligibility.",
                        ],
                      }),
                    ],
                  }),
                  e.length > 0
                    ? v === "deck" && f && L
                      ? i(ay, {
                          rows: e,
                          query: C,
                          local: f,
                          control: L,
                          selected: h,
                          show: b,
                        })
                      : l(P.Fragment, {
                          children: [
                            i("div", {
                              className: "fg-grid",
                              children: e.map((k, A) =>
                                i(
                                  vf,
                                  {
                                    item: k,
                                    index: A,
                                    query: C,
                                    local: f,
                                    expanded: h === k.id,
                                    setExpanded: (T) => b(T ? k.id : ""),
                                  },
                                  k.id,
                                ),
                              ),
                            }),
                            r > 1 &&
                              l("nav", {
                                className: "fg-pagination",
                                "aria-label": "Result pages",
                                children: [
                                  i("button", {
                                    className: "fg-icon",
                                    type: "button",
                                    "aria-label": "Previous page",
                                    disabled: o === 1,
                                    onClick: () => R(o - 1),
                                    children: i(Jn, {
                                      "aria-hidden": !0,
                                      size: 19,
                                    }),
                                  }),
                                  i("div", {
                                    children: w.map((k, A) =>
                                      l(
                                        "span",
                                        {
                                          children: [
                                            A > 0 &&
                                              w[A - 1] < k - 1 &&
                                              i("span", {
                                                "aria-hidden": "true",
                                                children: "\u2026",
                                              }),
                                            i("button", {
                                              type: "button",
                                              "aria-label": "Page " + k,
                                              "aria-current":
                                                o === k ? "page" : void 0,
                                              onClick: () => {
                                                k !== o && R(k);
                                              },
                                              children: k,
                                            }),
                                          ],
                                        },
                                        k,
                                      ),
                                    ),
                                  }),
                                  l("span", {
                                    className: "fg-page-text",
                                    children: ["Page ", o, " of ", r],
                                  }),
                                  i("button", {
                                    className: "fg-icon",
                                    type: "button",
                                    "aria-label": "Next page",
                                    disabled: o === r,
                                    onClick: () => R(o + 1),
                                    children: i($n, {
                                      "aria-hidden": !0,
                                      size: 19,
                                    }),
                                  }),
                                ],
                              }),
                          ],
                        })
                    : l("div", {
                        className: "fg-empty",
                        children: [
                          i(Bs, { size: 31, "aria-hidden": !0 }),
                          i("h3", {
                            children: x
                              ? "No opportunities match these filters"
                              : p
                                ? "Your shortlist is empty"
                                : "No public listings are open right now",
                          }),
                          i("p", {
                            children: x
                              ? "Try a broader search or remove a filter."
                              : p
                                ? "Choose Save on any card in the directory. You can return here to compare deadlines."
                                : "New listings appear here after FP verifies and publishes them.",
                          }),
                          x
                            ? i("button", {
                                className: "fg-btn fg-primary",
                                type: "button",
                                onClick: () => E(Ba),
                                children: "Reset filters",
                              })
                            : p
                              ? i("a", {
                                  className: "fg-btn fg-primary",
                                  href: "/dashboard/student",
                                  children: "Browse directory",
                                })
                              : null,
                          I &&
                            x &&
                            i("a", {
                              className: "fg-text",
                              target: "_blank",
                              rel: "noreferrer",
                              href:
                                "https://www.futurephysicians.org" + kf(t, 1),
                              children: "Check the full FP directory",
                            }),
                        ],
                      }),
                  I &&
                    i("noscript", {
                      children: l("p", {
                        children: [
                          "Open a listing title or use the",
                          " ",
                          i("a", {
                            href: "https://www.futurephysicians.org/opportunities",
                            children: "live directory",
                          }),
                          ". Interactive filters, saves and tracking need JavaScript.",
                        ],
                      }),
                    }),
                  !I &&
                    l("noscript", {
                      children: [
                        o > 1 &&
                          i("a", {
                            href: kf(t, o - 1),
                            children: "Previous page",
                          }),
                        " ",
                        o < r &&
                          i("a", { href: kf(t, o + 1), children: "Next page" }),
                      ],
                    }),
                ],
              }),
              y,
            ],
          }),
        ],
      });
}
const Vt = React;
function gC({ rows: e, initial: t, asOf: a, persist: o }) {
  let [n, s] = (0, Vt.useState)(Ba),
    [u, c] = (0, Vt.useState)(0),
    [d, p] = (0, Vt.useState)([]),
    [f, g] = (0, Vt.useState)(t),
    [m, v] = (0, Vt.useState)({}),
    S = (0, Vt.useRef)(new Map()),
    [L, y] = (0, Vt.useState)(""),
    h = jt(n).toString(),
    b = (0, Vt.useRef)(h);
  (0, Vt.useEffect)(() => {
    b.current = h;
  }, [h]);
  let x = (0, Vt.useMemo)(() => {
      let k = (A) => [...new Set(e.map((T) => T[A]).filter(Boolean))].sort();
      return {
        locations: k("place"),
        remoteTypes: k("format"),
        paidStatuses: k("compensation"),
        specialties: k("specialty"),
      };
    }, [e]),
    C = (0, Vt.useMemo)(() => To(e, n, a), [e, n, a]);
  (0, Vt.useEffect)(() => {
    function k() {
      let T = new URLSearchParams(location.search),
        F = { ...Ba };
      for (let me of Object.keys(F))
        me !== "eligibility" &&
          T.has(me) &&
          (F[me] = T.get(me)?.trim().slice(0, 120) || "");
      (["newest", "deadline", "recently-verified"].includes(F.sort) ||
        (F.sort = "newest"),
        s(F));
      let U = T.get("card") ?? history.state?.discoverAt,
        Q = To(e, F, a).findIndex((me) => me.id === U);
      (c(Math.max(0, Q)), p([]));
    }
    k();
    let A = () => {
      let T = new URLSearchParams(location.search);
      (T.delete("card"), T.toString() !== b.current && k());
    };
    return (
      window.addEventListener("popstate", A),
      () => window.removeEventListener("popstate", A)
    );
  }, []);
  let E = () => v(Object.fromEntries(S.current));
  async function R(k, A) {
    let T = A,
      F = S.current.get(k);
    if ((y(""), S.current.set(k, { want: T, failed: !1 }), E(), F && !F.failed))
      return;
    let U = e.find((_) => _.id === k)?.title;
    for (;;) {
      let _ = !1;
      try {
        _ = await o(k, T);
      } catch {}
      let Q = S.current.get(k).want;
      if (!_) {
        (S.current.set(k, { want: Q, failed: !0 }), E());
        return;
      }
      let me = T;
      if (
        (g((Pe) => (me ? [...new Set([...Pe, k])] : Pe.filter((G) => G !== k))),
        Q === T)
      ) {
        (S.current.delete(k),
          E(),
          y((T ? "Saved \xB7 " : "Removed \xB7 ") + U));
        return;
      }
      T = Q;
    }
  }
  let w = e
      .filter((k) =>
        m[k.id] && !m[k.id].failed ? m[k.id].want : f.includes(k.id),
      )
      .map((k) => k.id),
    I = Object.entries(m).filter(([, k]) => k.failed),
    D = Object.keys(m).length - I.length;
  return (
    (0, Vt.useEffect)(() => {
      if (!D) return;
      let k = (A) => {
        (A.preventDefault(), (A.returnValue = !0));
      };
      return (
        window.addEventListener("beforeunload", k),
        () => window.removeEventListener("beforeunload", k)
      );
    }, [D]),
    l("div", {
      className: "r14-discover fp-live-discover",
      children: [
        I.map(([k, A]) =>
          l(
            "div",
            {
              role: "alert",
              children: [
                "Couldn\u2019t confirm ",
                A.want ? "saving" : "removing",
                " ",
                e.find((T) => T.id === k)?.title,
                ".",
                " ",
                l("button", {
                  type: "button",
                  onClick: () => {
                    R(k, A.want);
                  },
                  children: ["Retry ", A.want ? "save" : "removal"],
                }),
              ],
            },
            k,
          ),
        ),
        i(Nf, {
          workspace: !0,
          view: "deck",
          rows: C,
          totalCount: C.length,
          page: 1,
          totalPages: 1,
          filters: n,
          options: x,
          isStudent: !0,
          onChange: (k) => {
            (s(k), c(0), p([]));
            let A = jt(k).toString();
            history.pushState(
              { ...history.state, discoverAt: null },
              "",
              location.pathname + (A ? "?" + A : ""),
            );
          },
          onCount: (k) => To(e, k, a).length,
          local: {
            account: !0,
            saved: w,
            tracked: [],
            toggle: (k) => {
              R(k, !w.includes(k));
            },
            add: () => {},
          },
          control: {
            at: u + d.length,
            turns: d,
            run: (k, A, T, F) => {
              (c(k - A.length), p(A));
              let U = new URL(location.href),
                _ = C[k]?.id;
              (_
                ? U.searchParams.set("card", _)
                : U.searchParams.delete("card"),
                history.replaceState(
                  { ...history.state, discoverAt: _ },
                  "",
                  U,
                ),
                T && R(T, !0),
                F && R(F, !1));
            },
          },
        }),
        i("p", {
          role: "status",
          className: "fp-save-notice",
          children: D ? "Updating Saved (" + D + ")\u2026" : L,
        }),
      ],
    })
  );
}
export { gC as SwipeDeck };
