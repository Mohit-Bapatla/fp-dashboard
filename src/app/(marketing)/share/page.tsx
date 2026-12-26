import Link from "next/link";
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
    <div className="mx-auto grid max-w-6xl items-start gap-8 px-5 py-10 md:grid-cols-[1.6fr_1fr]">
      <section className="min-w-0 print:hidden">
        <p className="fp-overline">FP Discover · Schools & chapters</p>
        <h1 className="my-4 font-display text-5xl">Build a shortlist</h1>
        <p className="mb-5 leading-7">
          Pick up to {maxItems} listings for a friend, class or club. Only these
          public listings travel with the link. Leave it empty to share the full
          directory.
        </p>
        <form className="space-y-3" action="/share">
          <input type="hidden" name="items" value={ids.join(",")} />
          {admin && (
            <fieldset className="rounded-xl border p-4">
              <legend>Campaign attribution</legend>
              <select
                name="channel"
                defaultValue={channel}
                aria-label="Campaign type"
                className="min-h-11 w-full"
              >
                <option value="s">No campaign</option>
                <option value="c">Chapter</option>
                <option value="a">Ambassador</option>
                <option value="h">School</option>
              </select>
              <label>
                Campaign key (2–36 lowercase letters, digits or hyphens, no
                names)
                <input
                  name="campaign"
                  className="w-full rounded-lg border p-3"
                  maxLength={36}
                  defaultValue={campaign}
                />
              </label>
            </fieldset>
          )}
          <label className="block text-sm font-semibold" htmlFor="list-search">
            Search by program or host
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              className="min-h-11 min-w-0 flex-1 rounded-lg border bg-background px-3"
              id="list-search"
              name="q"
              defaultValue={q}
              maxLength={80}
            />
            <button className="fp-button">Update</button>
          </div>
        </form>
        {ref ? (
          <p className="mt-3 text-sm">
            This link includes an anonymous referral code for measuring
            sign-ups.
          </p>
        ) : channel !== "s" ? (
          <p role="alert">Enter a valid campaign key to add attribution.</p>
        ) : null}
        {items.length > 0 && (
          <>
            <h2 className="mt-6 font-display text-3xl">
              Selected · {ids.length}
            </h2>
            {items.map((x) => (
              <div
                key={x.id}
                className="flex items-center justify-between gap-3 border-b py-2"
              >
                <span>{x.title}</span>
                <Link
                  className="py-3 font-semibold underline"
                  href={edit(ids.filter((id) => id !== x.id))}
                  prefetch={false}
                  aria-label={"Remove " + x.title}
                >
                  Remove
                </Link>
              </div>
            ))}
          </>
        )}
        {q && (
          <>
            <h2 className="mt-6 font-display text-3xl">Search results</h2>
            {!results.length && <p>Try another host or a shorter name.</p>}
            {results.map((x) => (
              <div
                key={x.id}
                className="flex items-center justify-between gap-4 border-b py-3"
              >
                <div>
                  <Link
                    href={"/opportunities/" + x.id}
                    target="_blank"
                    className="font-bold underline"
                  >
                    {x.title}
                  </Link>
                  <p className="text-sm">{x.organization.name}</p>
                </div>
                {ids.includes(x.id)
                  ? "Selected"
                  : ids.length < maxItems && (
                      <Link
                        href={edit([...ids, x.id])}
                        prefetch={false}
                        className="fp-button fp-button-secondary"
                        aria-label={"Add " + x.title}
                      >
                        Add
                      </Link>
                    )}
              </div>
            ))}
          </>
        )}
        <h2 className="mt-8 font-display text-3xl">For counselors</h2>
        <p className="my-3">
          Ask students to compare two hosts’ age rules, costs and travel
          requirements. Check each host’s page together before setting a
          reminder. Share the link alongside the QR code so everyone can open
          it.
        </p>
        <Link className="font-bold underline" href="/opportunities/guides">
          Browse opportunity guides
        </Link>
      </section>
      <ShareTools path={sharedPath(ids, ref)} count={ids.length} />
    </div>
  );
}
