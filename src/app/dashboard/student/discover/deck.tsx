"use client";

import { SwipeDeck } from "@/components/campus/deck";
import type { toListing } from "@/components/campus/listing";
import { updateDiscoverSave } from "../saved/actions";

export function DiscoverDeck({
  rows,
  initial,
  asOf,
}: {
  rows: ReturnType<typeof toListing>[];
  initial: string[];
  asOf: number;
}) {
  return (
    <SwipeDeck
      rows={rows}
      initial={initial}
      asOf={asOf}
      persist={updateDiscoverSave}
    />
  );
}
