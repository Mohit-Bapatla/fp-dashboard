import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({
  compact = false,
  campus = false,
  className,
  href = "/",
}: {
  compact?: boolean;
  campus?: boolean;
  className?: string;
  href?: string;
}) {
  return (
    <Link
      aria-label="Future Physicians home"
      className={cn("fp-wordmark", className)}
      href={href}
      prefetch={false}
    >
      <svg
        aria-hidden="true"
        className={campus ? undefined : "fp-monogram"}
        width="34"
        height="33"
        viewBox="0 0 48 46"
        fill="#0c5940"
      >
        {campus ? (
          <>
            <path
              fill="var(--wordmark-color, #0c5940)"
              d="M24 5C8-6 0 7 1 18c1 11 13 20 23 26C35 37 47 28 47 17 47 6 38-5 24 5Z"
            />
            <path d="m8 13 14 6v15L8 27Zm32 0-14 6v15l14-7Z" fill="#fffdf6" />
          </>
        ) : (
          <image
            href="/mark.svg"
            width="48"
            height="46"
            preserveAspectRatio="xMidYMid slice"
          />
        )}
      </svg>
      {!compact && <span>Future Physicians</span>}
    </Link>
  );
}
