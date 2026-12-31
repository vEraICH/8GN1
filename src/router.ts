// Addresses stand after "#", so the app can be served from any folder.
import { useEffect, useRef, useState } from "react";

type Entry = { i: number; from?: string };

let dirty = false;
/** Say at once that nothing is unsaved, such as just before leaving after a save. */
export const clearDirty = () => {
  dirty = false;
};

/** While `value` is true, leaving the page asks first. */
export function useUnsaved(value: boolean) {
  useEffect(() => {
    dirty = value;
    return () => {
      dirty = false;
    };
  }, [value]);
}

const read = () => location.hash.slice(1) || "/customers";

export const navigate = (to: string) => {
  location.hash = to;
};

export function useRouter() {
  const [path, setPath] = useState(read);
  const [ask, setAsk] = useState<{ go: () => void } | null>(null);
  const at = useRef({ i: (history.state as Entry | null)?.i ?? 0, path: read() });

  useEffect(() => {
    if ((history.state as Entry | null)?.i == null) history.replaceState({ i: at.current.i }, "");

    const onPop = () => {
      const next = read();
      let entry = history.state as Entry | null;
      if (entry?.i == null) {
        // A link to the address already shown replaces its entry; any other adds one.
        entry = next === at.current.path ? { i: at.current.i } : { i: at.current.i + 1, from: at.current.path };
        history.replaceState(entry, "");
      }
      if (next === at.current.path) {
        at.current.i = entry.i;
        return;
      }
      if (dirty) {
        // Put the address back, and ask.
        const delta = entry.i - at.current.i;
        history.go(-delta);
        setAsk({
          go: () => {
            dirty = false;
            history.go(delta);
          },
        });
        return;
      }
      at.current = { i: entry.i, path: next };
      setPath(next);
      setAsk(null);
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    addEventListener("popstate", onPop);
    addEventListener("beforeunload", onUnload);
    return () => {
      removeEventListener("popstate", onPop);
      removeEventListener("beforeunload", onUnload);
    };
  }, []);

  /** Go to `to` without leaving this page behind in the history. */
  const leave = (to: string) => {
    if ((history.state as Entry | null)?.from === to) {
      history.back();
      return;
    }
    const replace = () => {
      dirty = false;
      history.replaceState({ i: at.current.i }, "", `#${to}`);
      at.current.path = to;
      setPath(to);
      setAsk(null);
    };
    if (dirty) setAsk({ go: replace });
    else replace();
  };

  return { path, leave, ask, stay: () => setAsk(null) };
}
