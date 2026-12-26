import { headers } from "next/headers";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { getDirectoryViewer } from "@/lib/public/directory-viewer";
import type {
  PublicOpportunity,
  PublicOpportunitySummary,
} from "@/lib/public/opportunities";
import { siteConfig } from "@/lib/site-config";
import { GuideEntry } from "@/components/field-guide/guide-entry";
import s from "@/components/field-guide/entries.module.css";
import { PublicOpportunityCard } from "./public-opportunity-card";

export async function StructuredData({
  data,
}: {
  data: Record<string, unknown>;
}) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <script
      type="application/ld+json"
      nonce={nonce}
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          ...data,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export async function PublicList({
  items,
  indexed = false,
  guideStart,
}: {
  items: (PublicOpportunity | PublicOpportunitySummary)[];
  indexed?: boolean;
  guideStart?: number;
}) {
  const viewer = await getMarketingViewer();
  const student = await getDirectoryViewer(viewer);
  const saved = await student?.savedFor(items.map(({ id }) => id));
  const now = new Date();
  return (
    <>
      {indexed && (
        <StructuredData
          data={{
            "@type": "ItemList",
            itemListElement: items.map((o, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: siteConfig.url + "/opportunities/" + o.id,
              name: o.title,
            })),
          }}
        />
      )}
      {guideStart !== undefined ? (
        <ol start={guideStart} role="list" className={s.entries}>
          {items.map((item, i) => (
            <GuideEntry
              key={item.id}
              item={item}
              position={guideStart + i}
              now={now}
              viewerRole={viewer.role}
              saved={saved?.has(item.id)}
            />
          ))}
        </ol>
      ) : (
        <div
          className={
            items.length === 1
              ? "my-8 grid grid-cols-1"
              : items.length === 2
                ? "my-8 grid gap-5 md:grid-cols-2"
                : "my-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3"
          }
        >
          {items.map((item) => (
            <PublicOpportunityCard
              key={item.id}
              now={now}
              opportunity={item}
              viewerRole={viewer.role}
              saved={saved?.has(item.id)}
            />
          ))}
        </div>
      )}
    </>
  );
}
