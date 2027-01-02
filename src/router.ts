// A small hash router that can hold a person back while a form has unsaved changes.
// Each history entry keeps its place in the history, so a refused Back can be undone.
import { useEffect, useSyncExternalStore } from "react";

type Entry = { idx: number; prev?: string };
type State = { path: string; leave: (() => void) | null };

const read = () => window.location.hash.replace(/^#/, "") || "/customers";

let state: State = { path: read(), leave: null };
let index: number = (window.history.state as Entry | null)?.idx ?? 0;
let blocked = false;
let afterReturn: (() => void) | null = null;
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((tell) => tell());
}

window.history.replaceState({ ...window.history.state, idx: index }, "");

window.addEventListener("popstate", () => {
  let entry = window.history.state as Entry | null;
  if (entry?.idx === undefined) {
    // A link was followed: a new entry that has no place yet.
    entry = { idx: index + 1, prev: state.path };
    window.history.replaceState(entry, "");
  }
  if (afterReturn) {
    const then = afterReturn;
    afterReturn = null;
    then();
    return;
  }
  const path = read();
  const delta = entry.idx - index;
  if (blocked && path !== state.path && delta !== 0) {
    // Go back to the form first, then ask.
    afterReturn = () =>
      set({
        leave: () => {
          blocked = false;
          window.history.go(delta);
        },
      });
    window.history.go(-delta);
    return;
  }
  index = entry.idx;
  set({ path, leave: null });
});

window.addEventListener("beforeunload", (event) => {
  if (blocked) event.preventDefault();
});

export function navigate(to: string, { replace = false } = {}) {
  if (to === state.path) return;
  if (blocked) {
    set({
      leave: () => {
        blocked = false;
        navigate(to, { replace });
      },
    });
    return;
  }
  if (replace) {
    window.history.replaceState(window.history.state, "", `#${to}`);
  } else {
    index += 1;
    window.history.pushState({ idx: index, prev: state.path }, "", `#${to}`);
  }
  set({ path: to });
}

/** After a save: back to `to`, without leaving the form behind in the history. */
export function finish(to: string) {
  blocked = false;
  if ((window.history.state as Entry | null)?.prev === to) window.history.back();
  else navigate(to, { replace: true });
}

export const stay = () => set({ leave: null });

export function useRoute() {
  return useSyncExternalStore(
    (tell) => {
      listeners.add(tell);
      return () => void listeners.delete(tell);
    },
    () => state,
  );
}

export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    blocked = dirty;
    return () => {
      blocked = false;
    };
  }, [dirty]);
}
