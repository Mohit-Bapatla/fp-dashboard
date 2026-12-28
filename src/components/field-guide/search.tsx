import { Search, X } from "lucide-react";
import { useRef } from "react";
import styles from "./search.module.css";

// Tokenize once per keystroke. Keep diacritics and punctuation out of the way
// for terms like “résumé”, “high school” and “high-school”.
function normalize(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
export function indexFilter(query: string) {
  const terms = normalize(query).split(/\s+/);
  return (text: string) => {
    const entry = normalize(text);
    return terms.every((term) => entry.includes(term));
  };
}

export function IndexSearch({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div role="search" aria-label={label} className={styles.search}>
      <Search size={21} aria-hidden />
      <input
        ref={input}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        maxLength={100}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.preventDefault();
            onChange("");
          }
        }}
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onChange("");
            input.current?.focus();
          }}
        >
          <X size={20} aria-hidden />
        </button>
      )}
    </div>
  );
}
