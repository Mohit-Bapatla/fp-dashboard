import type { ComponentProps } from "react";

// Assets are already sized WebP variants with art-directed picture sources.
export function ModelImage({ alt = "", ...props }: ComponentProps<"img">) {
  // eslint-disable-next-line @next/next/no-img-element -- keep the hand-sized srcSet and picture fallbacks as supplied.
  return <img alt={alt} {...props} />;
}
