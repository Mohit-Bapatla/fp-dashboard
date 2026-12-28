import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import s from "./pagination.module.css";

export function Pager({
  path,
  label,
  current,
  total,
  anchor = "",
}: {
  path: string;
  label: string;
  current: number;
  total: number;
  anchor?: string;
}) {
  if (total < 2) return null;
  const href = (num: number) =>
    path + (num === 1 ? "" : "?page=" + num) + anchor;
  return (
    <nav className={s.nav} aria-label={label}>
      {current > 1 ? (
        <Link
          prefetch={false}
          rel="prev"
          href={href(current - 1)}
          aria-label="Previous page"
        >
          <ArrowLeft size={18} aria-hidden />
          <span>Previous</span>
        </Link>
      ) : (
        <span />
      )}
      <p>
        Page <strong>{current}</strong> of {total}
      </p>
      {current < total ? (
        <Link
          prefetch={false}
          rel="next"
          href={href(current + 1)}
          aria-label="Next page"
        >
          <span>Next</span>
          <ArrowRight size={18} aria-hidden />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
