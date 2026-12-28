"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { legacyTaskTarget, taskLink } from "@/lib/student/task-link";

export function WorkspaceTaskAnchor({
  path,
  page,
  target,
}: {
  path: string;
  page: number;
  target?: string;
}) {
  const router = useRouter();
  useEffect(() => {
    function recover() {
      const url = new URL(window.location.href);
      const id = legacyTaskTarget(url.hash, url.searchParams.get("task"));
      if (id && !document.getElementById("task-" + id)) {
        router.replace(taskLink(path, id));
      } else if (target && url.hash === "#task-" + target) {
        document.getElementById("task-" + target)?.scrollIntoView();
      }
    }
    recover();
    window.addEventListener("hashchange", recover);
    return () => window.removeEventListener("hashchange", recover);
  }, [page, path, router, target]);
  return null;
}
