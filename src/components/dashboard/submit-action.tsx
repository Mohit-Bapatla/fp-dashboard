"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import styles from "./submit-action.module.css";

type Review = {
  heading: string;
  subject: string;
  explanation?: ReactNode;
  /** When a decision is chosen in the same form, repeat the actual selection. */
  selection?: string;
  selectionLabel?: string;
  checkboxLabels?: { checked: string; unchecked: string };
  quantity?: { name: string; label: string };
  confirm: string;
  dismiss?: string;
  destructive?: boolean;
};

type SubmitActionProps = {
  children: ReactNode;
  pendingLabel: string;
  disabled?: boolean;
  className?: string;
  label?: string;
  name?: string;
  value?: string;
  review?: Review;
};

/** Keep the original form and server action as the only path to a write. */
export function SubmitAction({
  children,
  pendingLabel,
  disabled,
  className = "workspace-action",
  label,
  name,
  value,
  review,
}: SubmitActionProps) {
  const { pending } = useFormStatus();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [choice, setChoice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const id = useId();

  return (
    <>
      <button
        ref={opener}
        type={review ? "button" : "submit"}
        name={review ? undefined : name}
        value={review ? undefined : value}
        disabled={disabled || pending}
        aria-label={pending ? pendingLabel : label}
        aria-haspopup={review ? "dialog" : undefined}
        className={className}
        onClick={
          review
            ? (event) => {
                event.preventDefault();
                const form = event.currentTarget.form;
                if (!form?.reportValidity()) return;
                const selection =
                  review.selection && form.elements.namedItem(review.selection);
                setChoice(
                  selection instanceof HTMLSelectElement
                    ? (selection.selectedOptions[0]?.text ?? "")
                    : selection instanceof HTMLInputElement &&
                        selection.type === "checkbox" &&
                        review.checkboxLabels
                      ? review.checkboxLabels[
                          selection.checked ? "checked" : "unchecked"
                        ]
                      : "",
                );
                const amount =
                  review.quantity &&
                  form.elements.namedItem(review.quantity.name);
                setQuantity(
                  amount instanceof HTMLInputElement && amount.type === "number"
                    ? amount.value
                    : "",
                );
                setReviewing(true);
                dialog.current?.showModal();
              }
            : undefined
        }
      >
        {pending ? (
          <span className={styles.pending} role="status">
            {pendingLabel}
          </span>
        ) : (
          children
        )}
      </button>
      {review && (
        <>
          <dialog
            ref={dialog}
            aria-labelledby={id}
            aria-describedby={id + "-content"}
            className={styles.dialog}
            onClose={(event) => {
              if (event.currentTarget.open) return;
              setReviewing(false);
              // Base UI restores focus to its popover on the next frame. Return
              // to the same choice without overriding a user who already tabbed.
              requestAnimationFrame(() => {
                const button = opener.current;
                const focused = document.activeElement;
                if (
                  button &&
                  (focused === document.body ||
                    (focused?.matches('[role="dialog"]') &&
                      focused.contains(button)))
                ) {
                  button.focus({ preventScroll: true });
                }
              });
            }}
            onCancel={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === "Escape") event.stopPropagation();
            }}
          >
            <h2 id={id}>{review.heading}</h2>
            <div id={id + "-content"}>
              <strong>{review.subject}</strong>
              {(quantity || choice) && (
                <dl className={styles.summary}>
                  {quantity && review.quantity && (
                    <div>
                      <dt>{review.quantity.label}</dt>
                      <dd>{quantity}</dd>
                    </div>
                  )}
                  {choice && (
                    <div>
                      <dt>{review.selectionLabel ?? "Selected status"}</dt>
                      <dd>{choice}</dd>
                    </div>
                  )}
                </dl>
              )}
              {review.explanation && <p>{review.explanation}</p>}
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                className="workspace-secondary"
                onClick={() => dialog.current?.close()}
              >
                {review.dismiss ?? "Cancel"}
              </button>
              <button
                type="submit"
                className="workspace-action"
                data-destructive={review.destructive || undefined}
                name={name}
                value={value}
                disabled={disabled || pending || !reviewing}
                onClick={() => dialog.current?.close()}
              >
                {review.confirm}
              </button>
            </div>
          </dialog>
          <noscript>
            <details>
              <summary>{review.heading}</summary>
              <p>{review.subject}</p>
              {review.explanation && <p>{review.explanation}</p>}
              <button
                type="submit"
                name={name}
                value={value}
                disabled={disabled}
                className={className}
              >
                {review.confirm}
              </button>
            </details>
          </noscript>
        </>
      )}
    </>
  );
}
