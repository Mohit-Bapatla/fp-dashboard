import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type SaveAction = (id: string, save: boolean) => Promise<boolean>;
type Change = { desired: boolean; failed: boolean; uncertain?: boolean };
const maxUnconfirmed = 8;
type Changes = Map<string, Change>;

/**
 * Serialize writes per listing. Undo can arrive before the save response and
 * must run after that save. Repeated decisions collapse into the last intent.
 */
export async function syncSave(
  changes: Changes,
  id: string,
  desired: boolean,
  persist: SaveAction,
  publish: (confirmed?: boolean) => void,
) {
  const pending = changes.get(id);
  if (pending?.failed && !pending.uncertain && pending.desired !== desired) {
    changes.delete(id);
    publish();
    return;
  }
  if (pending && !pending.failed) {
    pending.desired = desired;
    publish();
    return;
  }

  const change: Change = { desired, failed: false };
  changes.set(id, change);
  publish();
  for (;;) {
    const sent = change.desired;
    let confirmed: boolean | undefined;
    try {
      confirmed = await persist(id, sent);
    } catch {
      // A network failure can leave the server state unknown. Offer a retry
      // instead of treating this as a successful local save.
    }
    if (!confirmed) {
      if (confirmed === false && sent !== change.desired) {
        // The server refused the first write and the student already undid
        // it. Never remove a pre-existing record in response to a failed save.
        changes.delete(id);
      } else {
        change.failed = true;
        if (confirmed === undefined) change.uncertain = true;
      }
      publish();
      return;
    }

    if (change.desired === sent) changes.delete(id);
    publish(sent);
    if (change.desired === sent) return;
  }
}

export function useSavedListings(
  initial: string[],
  persist: SaveAction,
  confirm: (id: string, saved: boolean) => void,
) {
  const router = useRouter();
  const queue = useRef<Changes>(new Map());
  const openingSaved = useRef(false);
  const [changes, setChanges] = useState<Changes>(new Map());
  const [receipt, setReceipt] = useState<string | null>(null);
  const confirmedIds = new Set(initial);
  const saved = new Set(confirmedIds);
  const failures = new Map<string, boolean>();
  for (const [id, change] of changes) {
    if (change.failed) failures.set(id, change.desired);
    else if (change.desired) saved.add(id);
    else saved.delete(id);
  }
  const pending = changes.size - failures.size;

  function visitSaved(event: { preventDefault: () => void }) {
    if (!pending) return;
    event.preventDefault();
    openingSaved.current = true;
  }

  function save(id: string, desired: boolean) {
    if (
      !queue.current.has(id) &&
      (saved.has(id) === desired || queue.current.size >= maxUnconfirmed)
    )
      return;
    setReceipt(null);
    void syncSave(queue.current, id, desired, persist, (result) => {
      if (result !== undefined) confirm(id, result);
      if (
        result &&
        !queue.current.has(id) &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        setReceipt(id);
      const snapshot = new Map<string, Change>();
      for (const [key, value] of queue.current) snapshot.set(key, { ...value });
      setChanges(snapshot);
      if (
        openingSaved.current &&
        [...snapshot.values()].every((operation) => operation.failed)
      ) {
        openingSaved.current = false;
        if (!snapshot.size) router.push("/dashboard/student/saved");
      }
    });
  }

  useEffect(() => {
    if (!pending) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending]);

  useEffect(
    () => () => {
      openingSaved.current = false;
    },
    [],
  );

  return {
    saved,
    save,
    pending,
    failures,
    visitSaved,
    confirmedIds,
    receipt,
    clearReceipt() {
      setReceipt(null);
    },
    canChange(id: string) {
      return changes.has(id) || changes.size < maxUnconfirmed;
    },
    isPending(id: string) {
      return changes.has(id) && !failures.has(id);
    },
  };
}
