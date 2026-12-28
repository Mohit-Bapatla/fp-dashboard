import { cn } from "@/lib/utils";

export type SocialPlatform = "instagram" | "linkedin" | "substack" | "tiktok";

export function SocialIcon({
  className,
  platform,
}: {
  className?: string;
  platform: SocialPlatform;
}) {
  if (platform === "substack") {
    return (
      <svg
        width="24"
        height="24"
        aria-hidden="true"
        className={cn("size-5", className)}
        data-substack-mark=""
        focusable="false"
        viewBox="0 0 1000 1000"
      >
        <path
          d="M764.166 348.371H236.319V419.402H764.166V348.371Z"
          fill="#FF6719"
        />
        <path
          d="M236.319 483.752V813.999L500.231 666.512L764.19 813.999V483.752H236.319Z"
          fill="#FF6719"
        />
        <path d="M764.166 213H236.319V284.019H764.166V213Z" fill="#FF6719" />
      </svg>
    );
  }

  if (platform === "instagram") {
    return (
      <svg
        width="24"
        height="24"
        aria-hidden="true"
        className={cn("size-5", className)}
        fill="none"
        focusable="false"
        viewBox="0 0 24 24"
      >
        <rect
          height="18"
          rx="5"
          stroke="currentColor"
          strokeWidth="2"
          width="18"
          x="3"
          y="3"
        />
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.4" cy="6.7" fill="currentColor" r="1.15" />
      </svg>
    );
  }

  if (platform === "tiktok") {
    return (
      <svg
        width="24"
        height="24"
        aria-hidden="true"
        className={cn("size-5", className)}
        fill="none"
        focusable="false"
        viewBox="0 0 24 24"
      >
        <path
          fill="currentColor"
          d="M16.2 2c.32 3.2 2.11 5.12 5.2 5.36v3.65a9.1 9.1 0 0 1-5.24-1.66v7.02a6.78 6.78 0 1 1-6.77-6.86c.37 0 .75.03 1.11.09v3.78a3.15 3.15 0 0 0-1.11-.2 3.1 3.1 0 1 0 3.1 3.12V2z"
        />
      </svg>
    );
  }

  return (
    <svg
      width="24"
      height="24"
      aria-hidden="true"
      className={cn("size-5", className)}
      fill="currentColor"
      focusable="false"
      viewBox="0 0 24 24"
    >
      <path d="M6.55 8.2H3.3v12.5h3.25V8.2ZM4.92 3.25a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8ZM9.25 8.2h3.12v1.72h.05c.43-.82 1.5-2.12 3.63-2.12 3.88 0 4.6 2.55 4.6 5.87v7.03H17.4v-6.23c0-1.49-.03-3.4-2.08-3.4-2.08 0-2.4 1.62-2.4 3.29v6.34H9.67V8.2h-.42Z" />
    </svg>
  );
}
