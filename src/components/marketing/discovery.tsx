import { JsonLd } from "./json-ld";
import { siteConfig } from "@/lib/site-config";

export type Destination = {
  href: string;
  title: string;
  detail?: string;
};

export function CollectionData({
  path,
  title,
  links,
}: {
  path: string;
  title: string;
  links: Destination[];
}) {
  const url = siteConfig.url;
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        url: url + path,
        isPartOf: { "@id": url + "/#website" },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: links.map((item, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: item.title,
            url: url + item.href,
          })),
        },
      }}
    />
  );
}
