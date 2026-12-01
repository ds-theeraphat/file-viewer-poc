import * as React from "react";
import { toast } from "sonner";

type ProgressItem = { id: string; label: string; status: string };

type ProgressToastOptions = {
  /** Status that keeps the loading toast up. */
  pending?: string;
  /** Gerund in the loading and failure text: `Provisioning instance "x"…`. */
  verb?: string;
  /** Status the row ends in on success; `null` when the row is deleted instead (a destroy). */
  completed?: string | null;
  /** Ending of the success toast: `instance "x" is ready.` */
  done?: string;
};

/** One loading toast per row in `pending`; it settles in place on `completed` or FAILED (a row that vanishes just dismisses it, unless `completed` is `null`). `items` comes from a list that polls while any row is pending. */
export function useProgressToasts(
  kind: string,
  items: ProgressItem[] | undefined,
  { pending = "DEPLOYING", verb = "Provisioning", completed = "ACTIVE", done = "is ready" }: ProgressToastOptions = {},
) {
  const shown = React.useRef(new Map<string, string>());
  const toastId = (id: string) => `progress:${pending}:${id}`;

  React.useEffect(() => {
    if (!items) return;
    const current = new Map(items.map((item) => [item.id, item]));

    for (const item of items) {
      if (item.status !== pending) continue;
      shown.current.set(item.id, item.label);
      toast.loading(`${verb} ${kind} "${item.label}"…`, { id: toastId(item.id) });
    }
    for (const [id, label] of shown.current) {
      const status = current.get(id)?.status;
      if (status === pending) continue;
      if (completed === null ? status === undefined : status === completed) toast.success(`${kind} "${label}" ${done}.`, { id: toastId(id) });
      else if (status === "FAILED") toast.error(`${verb} ${kind} "${label}" failed.`, { id: toastId(id) });
      else toast.dismiss(toastId(id));
      shown.current.delete(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- toastId only reads `pending`, listed.
  }, [kind, items, pending, verb, completed, done]);

  React.useEffect(() => {
    const map = shown.current;
    return () => {
      for (const id of map.keys()) toast.dismiss(toastId(id));
      map.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- unmount only.
  }, []);
}
