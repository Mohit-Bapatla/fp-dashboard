import { siteConfig } from "@/lib/site-config";

export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

const { url, name, links } = siteConfig;
export function PublisherGraph() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": url + "/#organization",
            name,
            url,
            sameAs: [
              links.instagram,
              links.linkedin,
              links.tiktok,
              links.newsletter,
            ],
          },
          {
            "@type": "WebSite",
            "@id": url + "/#website",
            name,
            url,
            publisher: { "@id": url + "/#organization" },
            inLanguage: "en",
          },
        ],
      }}
    />
  );
}
