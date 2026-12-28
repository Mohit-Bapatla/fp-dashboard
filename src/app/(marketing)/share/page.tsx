import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Check, Plus, Search, X } from "lucide-react";
import { ModelImage } from "@/components/campus/model-image";
import s from "@/components/opportunities/shortlist.module.css";
import { ShareTools } from "@/components/opportunities/share-tools";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import {
  getPublicCollection,
  getPublicOpportunities,
} from "@/lib/public/opportunities";
import { collectionIds, sharedPath, maxItems } from "@/lib/public/collections";
import { issueReferral } from "@/lib/public/referral";
import { createPublicMetadata } from "@/lib/public-metadata";

export const metadata = {
  ...createPublicMetadata({
    title: "Share FP Discover",
    path: "/share",
    description:
      "Curate healthcare opportunities for your classroom or chapter. Print a QR code or embed a collection on your school website.",
  }),
  robots: { index: false, follow: true },
};
export default async function Share({
  searchParams,
}: {
  searchParams: Promise<Record<string, unknown>>;
}) {
  const p = await searchParams;
  const selected = collectionIds(p.items);
  const q = typeof p.q === "string" ? p.q.trim().slice(0, 80) : "";
  const [viewer, items, results] = await Promise.all([
    getMarketingViewer(),
    getPublicCollection(selected),
    q ? getPublicOpportunities({ q, limit: 10 }) : [],
  ]);
  const ids = items.map((x) => x.id);
  const admin = viewer.role === "ADMIN" || viewer.role === "SUPER_ADMIN";
  const channel =
    admin && (p.channel === "a" || p.channel === "c" || p.channel === "h")
      ? p.channel
      : "s";
  const campaign =
    admin && typeof p.campaign === "string"
      ? p.campaign.toLowerCase().slice(0, 36)
      : "";
  const ref =
    viewer.userId && (viewer.role === "STUDENT" || channel !== "s")
      ? issueReferral(viewer.userId, channel, campaign)
      : null;
  const edit = (next: string[]) =>
    "/share?" +
    new URLSearchParams({
      items: next.join(","),
      q,
      channel,
      campaign,
    }).toString();
  return (
    <div className={"fp-studio " + s.shortlist}>
      <div className={s.bench + " " + s.frame}>
        <section className={s.picker}>
          <header>
            <p className={s.eyebrow}>Schools &amp; chapters</p>
            <EmphasizedHeading as="h1" before="Build a" emphasis="shortlist" />
            <p>
              Choose up to {maxItems} programs for a student, class or club.
              Share the link so they can review the listings together.
            </p>
          </header>
          <form action="/share" className={s.form}>
            <input type="hidden" name="items" value={ids.join(",")} />
            {admin && (
              <fieldset>
                <legend>Campaign attribution</legend>
                <label>
                  Campaign type
                  <select name="channel" defaultValue={channel}>
                    <option value="s">No campaign</option>
                    <option value="c">Chapter</option>
                    <option value="a">Ambassador</option>
                    <option value="h">School</option>
                  </select>
                </label>
                <label>
                  Campaign key
                  <input
                    name="campaign"
                    maxLength={36}
                    defaultValue={campaign}
                    aria-describedby="campaign-rules"
                  />
                  <small id="campaign-rules">
                    Use 2–36 lowercase letters, numbers or hyphens. Leave out
                    names.
                  </small>
                </label>
              </fieldset>
            )}
            <label htmlFor="list-search">Search by program or host</label>
            <div className={s.find}>
              <Search aria-hidden size={19} />
              <input
                id="list-search"
                type="search"
                name="q"
                defaultValue={q}
                maxLength={80}
                placeholder="Program or host"
              />
              <button type="submit" className="fp-button">
                {admin ? "Update" : "Search"}
              </button>
            </div>
          </form>
          {ref ? (
            <p className={s.info}>
              This link includes an anonymous referral code for measuring
              sign-ups.
            </p>
          ) : channel !== "s" ? (
            <p role="alert">Enter a valid campaign key to add attribution.</p>
          ) : null}
          <div className={s.selection}>
            <p aria-live="polite" aria-atomic="true">
              <strong>{ids.length}</strong> of {maxItems} selected
            </p>
            <a href="#print-sheet">
              QR code and link <ArrowDown size={16} aria-hidden />
            </a>
          </div>
          {ids.length === maxItems && (
            <p className={s.info}>
              Your shortlist is full. Remove a program to add another.
            </p>
          )}
          {ids.length !== selected.length && (
            <p className={s.info}>
              Some listings are no longer available. Only public opportunities
              appear in the link.
            </p>
          )}
          {items.length > 0 && (
            <ol aria-label="Selected opportunities" className={s.items}>
              {items.map((x) => (
                <li key={x.id}>
                  <span>{x.title}</span>
                  <Link
                    href={edit(ids.filter((id) => id !== x.id))}
                    prefetch={false}
                    scroll={false}
                    aria-label={"Remove " + x.title}
                  >
                    <X size={17} aria-hidden /> <span>Remove</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
          {q && (
            <section className={s.found}>
              <h2>Search results</h2>
              {!results.length && <p>Try another host or a shorter name.</p>}
              <ul className={s.items}>
                {results.map((x) => (
                  <li key={x.id}>
                    <div>
                      <Link
                        href={"/opportunities/" + x.id}
                        target="_blank"
                        rel="noopener noreferrer"
                        prefetch={false}
                      >
                        <span>{x.title}</span>{" "}
                        <ArrowUpRight size={16} aria-hidden />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </Link>
                      <p>{x.organization.name}</p>
                    </div>
                    {ids.includes(x.id) ? (
                      <span className={s.selected}>
                        <Check size={17} aria-hidden />
                        Selected
                      </span>
                    ) : (
                      ids.length < maxItems && (
                        <Link
                          href={edit([...ids, x.id])}
                          prefetch={false}
                          scroll={false}
                          aria-label={"Add " + x.title}
                        >
                          <Plus size={17} aria-hidden />
                          Add
                        </Link>
                      )
                    )}
                  </li>
                ))}
              </ul>
              {results.length === 10 && (
                <p className={s.info}>
                  Showing the first ten results. Use more of the title to narrow
                  the list.
                </p>
              )}
            </section>
          )}
        </section>
        <ShareTools path={sharedPath(ids, ref)} count={ids.length} />
        <section className={s.counselors}>
          <ModelImage
            src="/model/atelier/review-table-sm.webp"
            width={230}
            height={155}
            alt=""
            loading="lazy"
          />
          <div>
            <h2>For counselors</h2>
            <p>
              Ask students to compare two hosts’ age rules, costs and travel
              requirements. Check each host’s page together before setting a
              reminder. Share the link alongside the QR code so everyone can
              open it.
            </p>
            <Link href="/opportunities/guides">
              Browse opportunity guides <ArrowUpRight size={17} aria-hidden />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
