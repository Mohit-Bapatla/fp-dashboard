import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Future Physicians",
    short_name: "FP",
    description:
      "Verified healthcare opportunities and application tools for students.",
    start_url: "/",
    display: "standalone",
    background_color: "#fffdf6",
    theme_color: "#0c5940",
  };
}
