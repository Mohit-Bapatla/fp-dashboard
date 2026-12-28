"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import styles from "./dashboard.module.css";

export function DashboardMobileNavigation({
  workspaceLabel,
  children,
}: {
  workspaceLabel: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root onOpenChange={setOpen} open={open}>
      <Dialog.Trigger
        aria-label="Open dashboard navigation"
        className={styles.mobileToggle}
      >
        <Menu aria-hidden size={22} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className={styles.backdrop} />
        <Dialog.Popup
          className={`fp-studio ${styles.drawer}`}
          onClick={(event) => {
            if (event.target instanceof Element && event.target.closest("a"))
              setOpen(false);
          }}
        >
          <Dialog.Title className="sr-only">
            {workspaceLabel} dashboard navigation
          </Dialog.Title>
          <Dialog.Close
            aria-label="Close dashboard navigation"
            className={styles.close}
          >
            <X aria-hidden size={20} />
          </Dialog.Close>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
