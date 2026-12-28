"use client";

import { Popover } from "@base-ui/react/popover";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./records.module.css";

export function RecordActions({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        className={styles.trigger}
        aria-label={`Actions for ${title}`}
      >
        Actions <ChevronDown aria-hidden size={15} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          sideOffset={5}
          align="end"
          className={styles.positioner}
        >
          <Popover.Popup className={`fp-studio ${styles.popup}`}>
            <Popover.Title className={styles.popupTitle}>{title}</Popover.Title>
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
