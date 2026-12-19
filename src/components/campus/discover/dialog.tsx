import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import styles from "./deck.module.css";

export function DeckDialog({
  title,
  dismiss,
  children,
  actions,
  notice,
}: {
  title: string;
  dismiss: () => void;
  children: ReactNode;
  actions: ReactNode;
  notice?: ReactNode;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      className={styles.dialog}
      onKeyDown={(event) => {
        if (
          event.key === "Escape" &&
          event.target instanceof HTMLInputElement &&
          !event.nativeEvent.isComposing
        ) {
          event.preventDefault();
          dismiss();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div className={styles.dialogLayout}>
        <header>
          <h2 id={id}>{title}</h2>
          <button
            type="button"
            onClick={dismiss}
            aria-label={`Close ${title.toLowerCase()}`}
          >
            <X size={21} aria-hidden />
          </button>
        </header>
        <div className={styles.dialogBody}>{children}</div>
        <footer>
          {notice}
          <div>{actions}</div>
        </footer>
      </div>
    </dialog>
  );
}
