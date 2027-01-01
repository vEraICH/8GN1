import * as React from "react";
import { useClientLayoutEffect } from "./use-client-layout-effect";

/* Content that loads late, such as a `React.lazy` part, must not be heard outside the panel it is written in. The boundary
   around the page would put its fallback in the page's place, and our panels are put into the page by an effect: that
   fallback takes the effect back, the content is wanted no more, the page comes back, and so on until React stops the
   page (#758). So every panel has a boundary of its own around it. The panel comes when its content is there. */

interface Waits {
  /** Whether the panel is asked for. One that is closed before it has come is not waited for. */
  open: boolean;
  /** Takes it out. */
  gone?: () => void;
  /** Escape is for this part. It closes, and nothing else does. */
  onEscape?: (event: KeyboardEvent) => void;
  /** It also closes on a press or the focus outside this control. */
  beside?: React.RefObject<Element | null>;
  /** What was there already stays on the screen, as it was, until the new content is there. Returns how that ends. */
  keep?: () => void | (() => void);
  /** What `keep` left on the screen: a press or the focus in it is not beside. */
  inside?: () => Element | null;
  /** With `beside`, what to tell. */
  onLeave?: () => void;
}

export function Late({ children, ...waits }: Waits & { children: React.ReactNode }) {
  return <React.Suspense fallback={<Waiting {...waits} />}>{children}</React.Suspense>;
}

/** What is there until the content is: nothing to see, and the ways to leave that the panel itself would hear. */
function Waiting(props: Waits) {
  const latest = React.useRef(props);
  useClientLayoutEffect(() => {
    latest.current = props;
  });
  const { open, gone } = props;
  React.useEffect(() => {
    if (!open) gone?.();
  }, [open, gone]);
  useClientLayoutEffect(() => {
    const isOutside = (target: EventTarget | null) => {
      const control = latest.current.beside?.current;
      return latest.current.open && latest.current.beside && target instanceof Node && !control?.contains(target) && !latest.current.inside?.()?.contains(target);
    };
    let pressed: EventTarget | null = null;
    const down = (event: PointerEvent) => void (pressed = event.target);
    const up = (event: PointerEvent) => {
      if (pressed === event.target && isOutside(event.target)) latest.current.onLeave?.();
      pressed = null;
    };
    const focused = (event: FocusEvent) => {
      if (isOutside(event.target)) latest.current.onLeave?.();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.isComposing && latest.current.open) latest.current.onEscape?.(event);
    };
    // Content that loads late while the panel is already there: React hides the panel until it has come, and the browser
    // drops the focus that was in it. It is given back.
    const had = document.activeElement as HTMLElement | null;
    const hidden = had?.closest('[style*="display: none !important"]');
    const end = latest.current.keep?.();
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("focusin", focused);
    window.addEventListener("keydown", key, true);
    return () => {
      end?.();
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("focusin", focused);
      window.removeEventListener("keydown", key, true);
      if (hidden) queueMicrotask(() => had!.isConnected && had!.focus({ preventScroll: true }));
    };
  }, []);
  return null;
}

/** For `keep`: the panel stays on the screen and what is in it is dead. React takes nothing up from there until the new
 *  content has come: letters written in a field of the app's would be gone, and a button would do its work twice. The
 *  panel itself is not dead, or a press on it would go through to the page. What fits `alive` is left alone. */
export function freeze(panel: HTMLElement, alive = ":not(*)") {
  panel.style.removeProperty("display");
  if (panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
  const dead = ([...panel.children] as HTMLElement[]).filter((it) => !it.inert && !it.matches(alive));
  for (const it of dead) it.inert = true;
  return () => {
    for (const it of dead) it.inert = false;
  };
}

/** For `onEscape`: this key was the panel's. */
export function takeKey(event: KeyboardEvent) {
  event.preventDefault();
  event.stopImmediatePropagation();
}
