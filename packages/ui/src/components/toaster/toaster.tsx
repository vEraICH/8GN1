"use client";

import * as React from "react";
import { Toast, ToastAction, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "../toast/toast";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";

export type ToastVariant = "default" | "ok" | "warn" | "danger";
/** `action` is the one thing a toast may offer to do next. A toast with an action
 *  stays {@link ACTION_TOAST_MS} instead of 4s — someone has to be able to reach it. Clicking it runs
 *  `onClick` and dismisses the toast. */
export type ToastActionInput = { label: string; onClick: () => void };
type ToastInput = { title: string; description?: string; variant?: ToastVariant; action?: ToastActionInput };
type ToastItem = ToastInput & { id: number };

const ToastCtx = React.createContext<(t: ToastInput) => void>(() => {});

/** Fire a transient toast from anywhere under the provider, e.g. `toast({ title: "…", variant: "ok" })`
 *. No-op if somehow called outside the provider. */
export function useToast(): (t: ToastInput) => void {
  return React.useContext(ToastCtx);
}

// The imperative toast host over the Toast primitives (born in an app, then promoted to the design
// system — it's fully generic). Mount ONCE at a shell level that outlives whatever fires the
// toast (e.g. the app's root layout, above modals and full-page redirects), then fire via
// useToast() from anywhere beneath it.
/** How long to wait for the exit transition before dropping the node anyway. Comfortably
 *  past `--duration-fast` (120ms). This is not belt-and-braces: `transitionend` never fires for a node
 *  that was never painted — a toast fired into a tab that is backgrounded before it renders — and
 *  without a fallback that item would sit in state forever, holding a viewport slot nobody can see. */
const EXIT_FALLBACK_MS = 400;
/** How long a toast that carries an action stays up (a plain toast keeps the provider's 4s). */
export const ACTION_TOAST_MS = 10_000;

export function ToasterProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const nextId = React.useRef(0);
  /** Live nodes by id — the FLIP needs to measure them, and the exit needs to listen to them. */
  const nodes = React.useRef(new Map<number, HTMLElement>());
  /** Each node's viewport-relative top at the LAST commit: the "first" half of first-last-invert-play. */
  const tops = React.useRef(new Map<number, number>());

  const push = React.useCallback((t: ToastInput) => {
    nextId.current += 1;
    setItems((prev) => [...prev, { id: nextId.current, ...t }]);
  }, []);
  const remove = React.useCallback((id: number) => setItems((prev) => prev.filter((t) => t.id !== id)), []);
  /** The exit-fallback timers still pending. Cleared on unmount: one that outlives the provider fires into a torn-down page (in a test, a
   *  torn-down jsdom, where React then reads `window` and throws "window is not defined" as an unhandled error). */
  const fallbacks = React.useRef(new Set<number>());
  React.useEffect(() => {
    const pending = fallbacks.current;
    return () => {
      pending.forEach((t) => window.clearTimeout(t));
      pending.clear();
    };
  }, []);

  /** Radix decides WHEN a toast leaves — its 4s timer, the close button, a swipe — and
   *  says so by setting `data-state="closed"`. This decides when it is UNMOUNTED, which used to happen
   *  in the very same tick and is why no exit animation was possible: the node was gone before the
   *  attribute could do anything. `forceMount` keeps Radix from removing it out from under us. */
  const startLeave = React.useCallback(
    (id: number) => {
      const el = nodes.current.get(id);
      if (!el) {
        remove(id);
        return;
      }
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        remove(id);
      };
      el.addEventListener("transitionend", finish, { once: true });
      const timer = window.setTimeout(() => {
        fallbacks.current.delete(timer);
        finish();
      }, EXIT_FALLBACK_MS);
      fallbacks.current.add(timer);
    },
    [remove],
  );

  /** FLIP. When a toast unmounts the ones above it would otherwise teleport into the
   *  freed slot. Measure where each survivor was at the last commit, put it back there with a
   *  transform, then release it on the next frame so the browser has two distinct states to interpolate
   *  between. Setting and clearing the transform inside one frame is coalesced into no movement at all,
   *  which is the classic way to write a FLIP that silently does nothing. */
  useClientLayoutEffect(() => {
    const live = new Set(items.map((t) => t.id));
    tops.current.forEach((_, id) => {
      if (!live.has(id)) tops.current.delete(id);
    });

    nodes.current.forEach((el, id) => {
      if (!live.has(id)) {
        nodes.current.delete(id);
        return;
      }
      const top = el.getBoundingClientRect().top;
      const prev = tops.current.get(id);
      tops.current.set(id, top);
      if (prev === undefined || prev === top) return;

      el.removeAttribute("data-sliding");
      el.style.transform = `translateY(${prev - top}px)`;
      requestAnimationFrame(() => {
        el.setAttribute("data-sliding", "");
        el.style.transform = "";
        // Drop the slide transition once it lands, so the next exit uses its own faster curve rather
        // than inheriting --duration-move.
        el.addEventListener("transitionend", () => el.removeAttribute("data-sliding"), { once: true });
      });
    });
  }, [items]);

  return (
    <ToastCtx.Provider value={push}>
      <ToastProvider swipeDirection="right" duration={4000}>
        {children}
        {items.map((t) => (
          <Toast
            key={t.id}
            variant={t.variant}
            duration={t.action ? ACTION_TOAST_MS : undefined}
            // forceMount hands presence to us: Radix keeps rendering and keeps its `data-state`
            // honest, while `startLeave` owns the unmount.
            forceMount
            ref={(el) => {
              if (el) nodes.current.set(t.id, el);
              else nodes.current.delete(t.id);
            }}
            onOpenChange={(open) => !open && startLeave(t.id)}
          >
            <ToastTitle>{t.title}</ToastTitle>
            {t.description ? <ToastDescription>{t.description}</ToastDescription> : null}
            {t.action ? (
              <ToastAction altText={t.action.label} onClick={t.action.onClick}>
                {t.action.label}
              </ToastAction>
            ) : null}
            <ToastClose
              aria-label="Dismiss"
              className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded text-muted hover:bg-hover hover:text-foreground"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-3 w-3">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </ToastClose>
          </Toast>
        ))}
        <ToastViewport />
      </ToastProvider>
    </ToastCtx.Provider>
  );
}
