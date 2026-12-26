import { useId } from "react";
import styles from "./save-heart.module.css";

const outline =
  "M24 7C15-1 3 4 3 16c0 10 10 18 21 26 11-8 21-16 21-26C45 4 33-1 24 7Z";

/** A confirmation is a single event. Hydration, focus and a refreshed
 * server record should all render the settled mark immediately. */
export function SaveHeart({
  filled = false,
  confirmed = false,
  size = 21,
}: {
  filled?: boolean;
  confirmed?: boolean;
  size?: number;
}) {
  const clip = useId();
  const animate = filled && confirmed;
  return (
    <svg
      aria-hidden="true"
      className={styles.heart}
      width={size}
      height={size}
      viewBox="0 0 48 46"
      fill="none"
      focusable="false"
    >
      <path
        d={outline}
        fill={filled && !animate ? "#0c5940" : "none"}
        stroke="#0c5940"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {animate && (
        <>
          <defs>
            <clipPath id={clip}>
              <path d={outline} fill="#0c5940" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip})`}>
            <path
              className={styles.wave}
              fill="#0c5940"
              d="M-60 -6q12 -8 24 0t24 0t24 0t24 0t24 0v58h-120Z"
            />
          </g>
        </>
      )}
      {filled && (
        <path fill="#fffdf6" d="m10 13 12 5v14l-12-6Zm28 0-12 5v14l12-6Z" />
      )}
    </svg>
  );
}
