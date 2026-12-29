import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ConfirmDialog } from "@8gn1/ui";

type Router = {
  path: string;
  /** Leave after saving: go to `path` without asking and without keeping the form in history. */
  finish: (path: string) => void;
  /** Cancel: go to the page before this one, or to `fallback`. Asks first if there are changes. */
  back: (fallback: string) => void;
  dirty: { current: boolean };
};

const RouterContext = createContext<Router | null>(null);
export const useRouter = () => useContext(RouterContext)!;

const readPath = () => window.location.hash.slice(1) || "/customers";

export function RouterProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(readPath);
  const [asking, setAsking] = useState(false);
  const dirty = useRef(false);
  /** Where we are in this visit's history, and what was at each place. */
  const index = useRef(0);
  const visited = useRef<string[]>([]);
  const bypass = useRef(false);
  const wanted = useRef(0);

  const replace = useCallback((next: string) => {
    window.history.replaceState({ index: index.current }, "", `#${next}`);
    visited.current[index.current] = next;
    setPath(next);
  }, []);

  useEffect(() => {
    index.current = window.history.state?.index ?? 0;
    replace(readPath());

    function onChange() {
      let next: number | undefined = window.history.state?.index;
      if (next === undefined) {
        next = index.current + 1;
        window.history.replaceState({ index: next }, "");
        visited.current.length = next;
      }
      const step = next - index.current;
      if (step === 0 && readPath() === visited.current[next]) return;
      if (dirty.current && !bypass.current && step !== 0) {
        // Stay where we are, and ask. The step is taken again if the answer is yes.
        wanted.current = step;
        window.history.go(-step);
        setAsking(true);
        return;
      }
      bypass.current = false;
      dirty.current = false;
      index.current = next;
      visited.current[next] = readPath();
      setAsking(false);
      setPath(readPath());
    }
    function onUnload(e: BeforeUnloadEvent) {
      if (dirty.current) e.preventDefault();
    }
    // A link to the page you are on would replace this history entry and lose its number.
    function onClick(e: MouseEvent) {
      const link = (e.target as Element).closest("a");
      if (link?.getAttribute("href") === window.location.hash) e.preventDefault();
    }
    // popstate covers links and the back button alike. Listening to hashchange too would act twice.
    window.addEventListener("popstate", onChange);
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("popstate", onChange);
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick);
    };
  }, [replace]);

  useEffect(() => window.scrollTo(0, 0), [path]);

  const router = useMemo<Router>(
    () => ({
      path,
      dirty,
      finish: (next) => {
        dirty.current = false;
        if (visited.current[index.current - 1] === next) window.history.back();
        else replace(next);
      },
      back: (fallback) => {
        if (index.current > 0) window.history.back();
        else window.location.hash = fallback;
      },
    }),
    [path, replace],
  );

  return (
    <RouterContext.Provider value={router}>
      {children}
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Leave without saving?"
        description="What you have typed on this page will be lost."
        confirmLabel="Leave page"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setAsking(false);
          bypass.current = true;
          window.history.go(wanted.current);
        }}
      />
    </RouterContext.Provider>
  );
}

/** While `isDirty` is true, leaving the page asks first. */
export function useUnsavedChanges(isDirty: boolean) {
  const { dirty } = useRouter();
  useEffect(() => {
    dirty.current = isDirty;
    return () => {
      dirty.current = false;
    };
  }, [dirty, isDirty]);
}
