import type { MetadataRoute } from "next";

import { siteConfig } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")
    return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/partner-onboarding",
        "/dashboard",
        "/dashboard/",
        "/sign-in",
        "/sign-in/",
        "/sign-up",
        "/sign-up/",
        "/api",
        "/api/",
        "/data-deletion",
        "/data-deletion/",
      ],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
