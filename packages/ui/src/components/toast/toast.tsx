"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/cn";
import { Late } from "../../lib/late";
import { TOP_LAYER_CLASS } from "../../lib/panel";
import { Slot } from "../../lib/slot";
import { glide, GoneContext, keepSettled, spoken, stopsIn, useFrame } from "../../lib/toast-frame";
import { useBoth } from "../../lib/top-layer";
import { ToneSign } from "../../lib/tone-sign";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";
import { variants } from "../../lib/variants";
import { Button } from "../button/button";

/* A short message at the edge of the window that leaves by itself. The browser draws it above everything else; the rest is ours:
   - Where it is in the page: inside the dialog that is open, or its button could not be pressed (lib/toast-frame.ts).
   - The pile: the newest is whole and in front, the others show an edge. It opens into a list for a pointer, a finger or
     the focus. A `danger` toast is never in it: it stands whole, just above.
   - The time it stays, the swipe, the keys, and what a screen reader hears. */

interface Entry {
  id: number;
  /** A `danger` toast: whole, above the pile. */
  urgent: boolean;
  /** Its content is there. Until then it takes no place: it is not seen, and its time does not run. */
  seen: boolean;
}
/** Where the toasts are drawn, and where their words are said. */
interface Places {
  region: HTMLElement;
  whole: HTMLElement;
  pile: HTMLElement;
  polite: HTMLElement;
  assertive: HTMLElement;
}
/** What keeps the toasts: a pointer on the pile, a finger that touched it, the focus in it by a key or by a press. */
interface Held {
  point: boolean;
  touch: boolean;
  focus: "key" | "press" | null;
}
const FREE: Held = { point: false, touch: false, focus: null };

/** What the toasts and their place ask. */
interface ToastsState {
  duration: number;
  /** In the order they came. */
  entries: Entry[];
  places: Places | null;
  held: Held;
  /** The pile is a list now. */
  open: boolean;
  /** The person has left the window. */
  away: boolean;
}

/** Keeps that outside React's state, and is itself handed down once. A context that changed would make React throw away
 *  every part of the page that a server drew and that still waits for its code, with what a person has written there. */
function newToasts(duration: number) {
  const first: ToastsState = { duration, entries: [], places: null, held: FREE, open: false, away: false };
  let now = first;
  const all = new Set<() => void>();
  const change = (part: Partial<ToastsState>) => {
    const next = { ...now, ...part };
    const several = piled(next.entries).length > 1;
    // What is gone cannot be left, so nobody would say that it is free again.
    if (!next.entries.some((one) => one.seen)) next.held = FREE;
    else if (!several && next.held.touch) next.held = { ...next.held, touch: false };
    next.open = several && (next.held.point || next.held.touch || next.held.focus === "key");
    if ((Object.keys(next) as (keyof ToastsState)[]).every((key) => next[key] === now[key])) return;
    now = next;
    for (const tell of [...all]) tell();
  };
  return {
    get: () => now,
    first: () => first,
    hear: (tell: () => void) => {
      all.add(tell);
      return () => void all.delete(tell);
    },
    /** What the parts can do. These never change. */
    does: {
      enter: (entry: Entry) => change({ entries: now.entries.some((one) => one.id === entry.id) ? now.entries.map((one) => (one.id === entry.id ? entry : one)) : [...now.entries, entry] }),
      leave: (id: number) => {
        if (now.entries.some((one) => one.id === id)) change({ entries: now.entries.filter((one) => one.id !== id) });
      },
      setPlaces: (places: Places | null) => change({ places }),
      hold: (held: Partial<Held>) => {
        if (!Object.entries(held).every(([key, value]) => now.held[key as keyof Held] === value)) change({ held: { ...now.held, ...held } });
      },
      /** What had the focus before it came to the toasts. Only while they have it. */
      before: { current: null as HTMLElement | null },
    },
    lasts: (duration: number) => change({ duration }),
    look: (away: boolean) => change({ away }),
  };
}
const ToastsContext = React.createContext<ReturnType<typeof newToasts> | null>(null);
function useToasts(part: string) {
  const kept = React.useContext(ToastsContext);
  if (!kept) throw new Error(`<${part}> must be inside <ToastProvider>.`);
  return { ...React.useSyncExternalStore(kept.hear, kept.get, kept.first), ...kept.does };
}
/** Closes the toast around it. */
const CloseContext = React.createContext<(() => void) | null>(null);
function useClose(part: string) {
  const close = React.useContext(CloseContext);
  if (!close) throw new Error(`<${part}> must be inside <Toast>.`);
  return close;
}
/** The toast that this element is, and how the Escape key closes it. */
const closers = new WeakMap<Element, () => void>();

/** Where the focus goes back to. A menu or a popover closes when the focus leaves it, so there it is its control. */
function placeOf(el: HTMLElement) {
  const panel = el.closest("[popover][id]");
  return (panel && document.querySelector<HTMLElement>(`[aria-controls=${JSON.stringify(panel.id)}]`)) || el;
}
/** Gives the focus back to what had it. If that cannot take it, nothing has the focus. */
function giveBack(before: React.RefObject<HTMLElement | null>) {
  const now = document.activeElement as HTMLElement | null;
  before.current?.focus({ preventScroll: true });
  if (document.activeElement === now) now?.blur();
}

const piled = (entries: Entry[]) => entries.filter((entry) => entry.seen && !entry.urgent);

/** Beside the content of a toast, under the same boundary: it is in the page when all of that content is. */
function Here({ seen }: { seen: (is: boolean) => void }) {
  useClientLayoutEffect(() => {
    seen(true);
    return () => seen(false);
  }, [seen]);
  return null;
}

export interface ToastProviderProps {
  children?: React.ReactNode;
  /** How long a toast stays, in milliseconds. */
  duration?: number;
}

export function ToastProvider({ children, duration = 4000 }: ToastProviderProps) {
  const [kept] = React.useState(() => newToasts(duration));
  useClientLayoutEffect(() => kept.lasts(duration), [kept, duration]);

  React.useEffect(() => {
    const look = (event: Event) => kept.look(event.type === "blur" || document.hidden);
    window.addEventListener("blur", look);
    window.addEventListener("focus", look);
    document.addEventListener("visibilitychange", look);
    return () => {
      window.removeEventListener("blur", look);
      window.removeEventListener("focus", look);
      document.removeEventListener("visibilitychange", look);
    };
  }, [kept]);

  return <ToastsContext.Provider value={kept}>{children}</ToastsContext.Provider>;
}

/** Remembers where each toast was seen just before a change, and lets it glide from there. */
class Glide extends React.Component<{ region: React.RefObject<HTMLElement | null>; entries: Entry[]; open: boolean }> {
  getSnapshotBeforeUpdate(was: Readonly<Glide["props"]>) {
    if (was.entries === this.props.entries && was.open === this.props.open) return null;
    // One that was not seen has no place to glide from.
    return [...(this.props.region.current?.querySelectorAll<HTMLElement>("[data-8gn1-toast]:not([hidden])") ?? [])].map((el) => [el, el.getBoundingClientRect()] as const);
  }
  componentDidUpdate(_props: unknown, _state: unknown, seen: (readonly [HTMLElement, DOMRect])[] | null) {
    seen?.forEach(([el, from]) => el.isConnected && glide(el, from));
  }
  render() {
    return null;
  }
}

export interface ToastViewportProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The keys that bring the focus to the toasts, as `event.code` or as `altKey`, `ctrlKey`, `metaKey`, `shiftKey`. */
  hotkey?: string[];
  /** What a screen reader calls the place of the toasts. `{hotkey}` becomes the keys. */
  label?: string;
}

const LIST = "flex flex-col gap-2.5 empty:hidden";
/** Room for the edges, so that they belong to the pile when a pointer or a finger comes. */
const EDGES = ["", "pt-2", "pt-4"];

export const ToastViewport = React.forwardRef<HTMLDivElement, ToastViewportProps>((props, ref) => {
  const slot = React.useRef<HTMLDivElement>(null);
  const frame = useFrame(slot, useClientLayoutEffect);
  return (
    <div ref={slot} style={{ display: "contents" }}>
      {frame && createPortal(<Region {...props} ref={ref} frame={frame} slotRef={slot} />, frame)}
    </div>
  );
});
ToastViewport.displayName = "ToastViewport";

const Region = React.forwardRef<HTMLDivElement, ToastViewportProps & { frame: HTMLElement; slotRef: React.RefObject<HTMLElement | null> }>(
  ({ hotkey = ["F8"], label = "Notifications ({hotkey})", frame, slotRef, className, ...props }, ref) => {
    const toasts = useToasts("ToastViewport");
    const { entries, open, setPlaces, hold, before } = toasts;
    const region = React.useRef<HTMLDivElement>(null);
    const whole = React.useRef<HTMLOListElement>(null);
    const pile = React.useRef<HTMLOListElement>(null);
    const polite = React.useRef<HTMLDivElement>(null);
    const assertive = React.useRef<HTMLDivElement>(null);
    const some = entries.some((entry) => entry.seen);
    const latest = React.useRef({ open, hotkey, some });
    useClientLayoutEffect(() => {
      latest.current = { open, hotkey, some };
    });

    useClientLayoutEffect(() => {
      setPlaces({ region: region.current!, whole: whole.current!, pile: pile.current!, polite: polite.current!, assertive: assertive.current! });
      return () => setPlaces(null);
    }, [setPlaces]);

    useClientLayoutEffect(() => {
      const unfocused = () => {
        before.current = null;
        hold({ focus: null });
      };
      if (some) return keepSettled(frame, slotRef.current!, region.current!, unfocused);
    }, [some, frame, slotRef, before, hold]);

    // By hand, because React hands the events of a toast to where it is written and not to where it is drawn.
    React.useEffect(() => {
      const all = region.current!;
      const list = pile.current!;
      const page = all.ownerDocument;
      /** The kind of the last press, until a key is used. */
      let last: string | null = null;
      const pointed = (event: PointerEvent) => event.pointerType !== "touch" && hold({ point: event.type === "pointerenter" });
      const pressed = (event: PointerEvent) => {
        last = event.pointerType;
        if (!list.contains(event.target as Node)) hold({ touch: false });
      };
      const clicked = (event: MouseEvent) => {
        // Not for a mouse, which has opened it by pointing. A press on a button does just what the button does.
        if (last !== "mouse" && !(event.target as Element).closest(`button, a, input, select, textarea, [role="button"]`)) hold({ touch: true });
      };
      const focused = (event: FocusEvent) => {
        const other = event.relatedTarget as HTMLElement | null;
        if (other && all.contains(other)) return;
        if (event.type === "focusout") {
          // When the person leaves the window, the toasts keep the focus and get it again.
          if (!all.contains(page.activeElement)) before.current = null;
          return hold({ focus: null });
        }
        if (other) before.current = placeOf(other);
        hold({ focus: last ? "press" : "key" });
      };
      const key = (event: KeyboardEvent) => {
        last = null;
        if (!latest.current.some || event.isComposing) return;
        const keys = latest.current.hotkey;
        if (keys.length && keys.every((one) => event.code === one || (event as unknown as Record<string, unknown>)[one] === true)) return all.focus({ preventScroll: true });
        const inside = all.contains(page.activeElement);
        if (event.key === "Escape" && (inside || latest.current.open)) {
          // Ours alone: a dialog around it hears the same key.
          event.preventDefault();
          event.stopImmediatePropagation();
          const toast = inside ? page.activeElement!.closest("[data-8gn1-toast]") : null;
          if (toast) return closers.get(toast)?.();
          hold(FREE);
          if (inside) giveBack(before);
        }
        // The toasts come first in a dialog. Backwards from there, the Tab key goes on at its end.
        if (event.key === "Tab" && event.shiftKey && inside && frame.parentElement !== slotRef.current) {
          if (page.activeElement !== all && page.activeElement !== stopsIn(all)[0]) return;
          const end = stopsIn(frame.parentElement!).filter((stop) => !frame.contains(stop)).pop();
          if (!end) return;
          event.preventDefault();
          end.focus();
        }
      };
      list.addEventListener("pointerenter", pointed);
      list.addEventListener("pointerleave", pointed);
      list.addEventListener("click", clicked);
      all.addEventListener("focusin", focused);
      all.addEventListener("focusout", focused);
      page.addEventListener("pointerdown", pressed, true);
      window.addEventListener("keydown", key, true);
      return () => {
        list.removeEventListener("pointerenter", pointed);
        list.removeEventListener("pointerleave", pointed);
        list.removeEventListener("click", clicked);
        all.removeEventListener("focusin", focused);
        all.removeEventListener("focusout", focused);
        page.removeEventListener("pointerdown", pressed, true);
        window.removeEventListener("keydown", key, true);
      };
    }, [before, frame, hold, slotRef]);

    const edges = Math.min(Math.max(piled(entries).length - 1, 0), 2);
    return (
      <>
        <div
          ref={useBoth(region, ref)}
          role="region"
          aria-label={label.replace("{hotkey}", hotkey.join("+").replace(/Key/g, "").replace(/Digit/g, ""))}
          tabIndex={-1}
          data-8gn1-toast-viewport=""
          className={cn(
            TOP_LAYER_CLASS,
            "pointer-events-auto bottom-5 right-5 z-60 flex w-96 max-w-none flex-col gap-2.5 corner-md bg-transparent focus-ring max-sm:inset-x-3 max-sm:bottom-3 max-sm:w-auto",
            className,
            !some && "hidden",
          )}
          {...{ popover: "manual" }}
          {...props}
        >
          <ol ref={whole} className={LIST} />
          <ol ref={pile} data-open={open || undefined} className={cn(LIST, "relative", !open && EDGES[edges])} />
          <Glide region={region} entries={entries} open={open} />
        </div>
        {/* Here before there is anything to say, or a screen reader does not hear it. */}
        <div ref={polite} aria-live="polite" className="sr-only" />
        <div ref={assertive} aria-live="assertive" className="sr-only" />
      </>
    );
  },
);
Region.displayName = "ToastViewport";

const dots = variants(
  "group/toast grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-2.5 transition-[opacity,visibility] duration-[var(--duration-base)] before:size-2 before:rounded-full before:content-[''] forced-colors:before:hidden",
  { variant: { default: "before:bg-primary", ok: "before:bg-success", warn: "before:bg-warning", danger: "before:bg-danger" } },
  { variant: "default" },
);
/* With forced colours a dot of another colour is no dot of another kind, so the tone's own drawing stands where the dot
   did: the same drawings as a `Banner`'s (lib/tone-sign.tsx). Without them it is not drawn, and takes no place. */
const SIGNS = { default: "info", ok: "success", warn: "warning", danger: "danger" } as const;
/** Behind the newest one, only an edge of it is seen: as high as the newest, a step narrower and a step up. */
const BEHIND = ["relative", "absolute inset-x-0 top-2 bottom-0 overflow-hidden -translate-y-2 scale-x-95", "absolute inset-x-0 top-2 bottom-0 overflow-hidden -translate-y-4 scale-x-90"];

export interface ToastProps extends React.LiHTMLAttributes<HTMLLIElement> {
  /** What kind of message it is. `danger` is said at once, and is never hidden behind another. */
  variant?: "default" | "ok" | "warn" | "danger";
  /** Whether it is there, when you keep the state yourself. Use it with `onOpenChange`. */
  open?: boolean;
  /** Whether it is there at first, when `Toast` keeps the state. */
  defaultOpen?: boolean;
  /** Called when it leaves: its time is over, or a person sent it away. */
  onOpenChange?: (open: boolean) => void;
  /** How long this one stays, in milliseconds. `Infinity` is until it is closed. */
  duration?: number;
}

export const Toast = React.forwardRef<HTMLLIElement, ToastProps>(({ open: controlled, defaultOpen = true, onOpenChange, ...props }, ref) => {
  const [own, setOwn] = React.useState(defaultOpen);
  const open = controlled ?? own;
  const onGone = React.useContext(GoneContext);
  // It is in the page while it is open, and until its leaving movement has ended.
  const [there, setThere] = React.useState(open);
  if (open && !there) setThere(true);
  const told = React.useRef(false);
  const close = () => {
    if (!open || told.current) return;
    told.current = true; // A press and the clock can come together.
    queueMicrotask(() => (told.current = false));
    if (controlled === undefined) setOwn(false);
    onOpenChange?.(false);
  };
  const gone = () => {
    setThere(false);
    onGone();
  };
  return there ? <Message {...props} ref={ref} open={open} close={close} gone={gone} /> : null;
});
Toast.displayName = "Toast";

/** A finger must go this far, in pixels, before it is a swipe, and this far to send the toast away. */
const SWIPE_FROM = 10;
const SWIPE_AWAY = 50;
/** How long to wait for the end of the leaving movement. A page in the background never says that it ended. */
const LEAVE_MS = 400;
/** When the words are said: after their place is in the page, and long enough for a screen reader to take them. */
const SAY_AFTER_MS = 100;
const SAY_FOR_MS = 1000;

let count = 0;
type MessageProps = Omit<ToastProps, "open" | "defaultOpen" | "onOpenChange"> & { open: boolean; close: () => void; gone: () => void };

const Message = React.forwardRef<HTMLLIElement, MessageProps>(
  ({ variant = "default", open, close, gone, duration, className, children, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onPointerEnter, onPointerLeave, ...props }, ref) => {
    const toasts = useToasts("Toast");
    const { entries, enter, leave, places, held, away, before } = toasts;
    const [id] = React.useState(() => ++count);
    const urgent = variant === "danger";
    const [here, setHere] = React.useState(false);
    const el = React.useRef<HTMLLIElement>(null);
    const both = useBoth(el, ref);
    const calls = React.useRef({ close, gone });
    useClientLayoutEffect(() => {
      calls.current = { close, gone };
    });

    useClientLayoutEffect(() => () => leave(id), [id, leave]);
    useClientLayoutEffect(() => enter({ id, urgent, seen: here }), [id, urgent, here, enter]);
    /** As all toasts know it, and not as this one does: it is uncovered in the same drawing that gives it a place. A moment
     *  earlier, and `Glide` would take it for one that stood there, and let it fly in from the corner of the page. */
    const seen = entries.some((entry) => entry.id === id && entry.seen);
    /** The list it is drawn in, once it is known. With another list it is another element. */
    const list = places && entries.some((entry) => entry.id === id) ? (urgent ? places.whole : places.pile) : null;
    const drawn = list !== null && seen;
    const pile = piled(entries);
    const depth = urgent || !seen ? 0 : pile.length - 1 - pile.findIndex((entry) => entry.id === id);
    const behind = depth > 0 && !toasts.open;

    React.useEffect(() => {
      if (list) closers.set(el.current!, () => calls.current.close());
    }, [list]);

    // The clock. What is left of the time is kept while it waits.
    const stays = duration ?? toasts.duration;
    const [pointed, setPointed] = React.useState(false);
    const waits = away || toasts.open || held.focus !== null || (urgent ? pointed : held.point);
    const left = React.useRef(stays);
    React.useEffect(() => {
      left.current = stays;
    }, [open, stays]);
    React.useEffect(() => {
      if (!open || !drawn || waits || !Number.isFinite(stays)) return;
      const from = Date.now();
      const clock = window.setTimeout(() => calls.current.close(), left.current);
      return () => {
        window.clearTimeout(clock);
        left.current = Math.max(0, left.current - (Date.now() - from));
      };
    }, [open, drawn, waits, stays]);

    // A screen reader hears it once, when it comes, also when it is behind. And again when it becomes a failure.
    const [words, setWords] = React.useState("");
    React.useEffect(() => {
      if (!open || !drawn) return;
      const say = window.setTimeout(() => setWords(spoken(el.current!.firstElementChild as HTMLElement)), SAY_AFTER_MS);
      const done = window.setTimeout(() => setWords(""), SAY_AFTER_MS + SAY_FOR_MS);
      return () => {
        window.clearTimeout(say);
        window.clearTimeout(done);
        setWords("");
      };
    }, [open, drawn, urgent]);

    // It leaves: the focus finds another place first, then it is out of the page when its movement has ended.
    useClientLayoutEffect(() => {
      if (open) return;
      const toast = el.current;
      const finish = () => {
        leave(id);
        calls.current.gone();
      };
      // One that was never seen leaves without a movement.
      if (!toast || !places || toast.hidden) return finish();
      const focused = toast.ownerDocument.activeElement;
      // Safari does not give the focus to a button that is pressed, but to the place of the toasts around it.
      if (focused === places.region || toast.contains(focused)) {
        const other = held.focus === "key" && places.region.querySelector('[data-8gn1-toast][data-state="open"]:not([hidden])');
        if (other) places.region.focus({ preventScroll: true });
        else giveBack(before);
      }
      const ended = (event: Event) => event.target === toast && finish();
      toast.addEventListener("transitionend", ended);
      const late = window.setTimeout(finish, LEAVE_MS);
      return () => {
        toast.removeEventListener("transitionend", ended);
        window.clearTimeout(late);
      };
      // Once, when it closes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // Does the action fit beside the title? If not, a phone puts it below.
    useClientLayoutEffect(() => {
      if (!list || typeof ResizeObserver === "undefined") return;
      const row = el.current!.firstElementChild!;
      const fit = () => {
        row.removeAttribute("data-tight");
        const title = row.querySelector<HTMLElement>("[data-8gn1-toast-title]");
        if (title && row.querySelector("[data-8gn1-toast-action]") && title.offsetHeight > 1.5 * Number.parseFloat(getComputedStyle(title).lineHeight)) row.setAttribute("data-tight", "");
      };
      const watch = new ResizeObserver(fit);
      watch.observe(row);
      fit();
      return () => watch.disconnect();
    }, [list]);

    const swipe = React.useRef<{ x: number; y: number; on: boolean } | null>(null);
    const stop = () => {
      swipe.current = null;
      delete el.current!.dataset.swipe;
      el.current!.style.removeProperty("--toast-swipe");
    };
    if (!list) return null;
    return (
      <>
        {createPortal(
          <li
            ref={both}
            // The movement of the theme hangs on this, and not on a class that a caller could drop.
            data-8gn1-toast=""
            data-state={open ? "open" : "closed"}
            data-behind={behind || undefined}
            hidden={!seen}
            className={cn("corner-md border border-border bg-surface p-3 shadow-overlay touch-pan-y", BEHIND[toasts.open ? 0 : Math.min(depth, 2)], behind && pile.length > 2 && "top-4", behind && depth > 2 && "opacity-0", className, !seen && "hidden")}
            {...props}
            onPointerEnter={(event) => {
              onPointerEnter?.(event);
              if (event.pointerType !== "touch") setPointed(true);
            }}
            onPointerLeave={(event) => {
              onPointerLeave?.(event);
              setPointed(false);
            }}
            onPointerDown={(event) => {
              onPointerDown?.(event);
              if (event.pointerType === "touch" && event.isPrimary && open && !behind) swipe.current = { x: event.clientX, y: event.clientY, on: false };
            }}
            onPointerMove={(event) => {
              onPointerMove?.(event);
              const now = swipe.current;
              if (!now) return;
              const x = event.clientX - now.x;
              const y = Math.abs(event.clientY - now.y);
              if (!now.on) {
                if (Math.max(Math.abs(x), y) < SWIPE_FROM) return;
                if (x < y) return void (swipe.current = null); // Up, down or to the left: not away.
                now.on = true;
                el.current!.setPointerCapture?.(event.pointerId);
                el.current!.dataset.swipe = "move";
              }
              el.current!.style.setProperty("--toast-swipe", `${Math.max(0, x)}px`);
            }}
            onPointerUp={(event) => {
              onPointerUp?.(event);
              const now = swipe.current;
              if (!now) return;
              stop();
              if (now.on && event.clientX - now.x > SWIPE_AWAY) close();
            }}
            onPointerCancel={(event) => {
              onPointerCancel?.(event);
              if (swipe.current) stop();
            }}
          >
            <CloseContext.Provider value={close}>
              <div className={cn(dots({ variant }), behind && "opacity-0")} style={behind ? { visibility: "hidden" } : undefined}>
                <ToneSign of={SIGNS[variant]} aria-hidden="true" className="col-start-1 row-start-1 hidden size-4 forced-colors:block" />
                <Late open={open}>
                  {children}
                  <Here seen={setHere} />
                </Late>
              </div>
            </CloseContext.Provider>
          </li>,
          list,
        )}
        {words && createPortal(<div>{words}</div>, urgent ? places!.assertive : places!.polite)}
      </>
    );
  },
);
Message.displayName = "Toast";

export type ToastTitleProps = React.HTMLAttributes<HTMLDivElement>;

export const ToastTitle = React.forwardRef<HTMLDivElement, ToastTitleProps>(({ className, ...props }, ref) => (
  <div ref={ref} data-8gn1-toast-title="" className={cn("col-start-2 row-start-1 wrap-anywhere text-body role-strong", className)} {...props} />
));
ToastTitle.displayName = "ToastTitle";

export type ToastDescriptionProps = React.HTMLAttributes<HTMLDivElement>;

export const ToastDescription = React.forwardRef<HTMLDivElement, ToastDescriptionProps>(({ className, ...props }, ref) => (
  <div ref={ref} data-8gn1-toast-description="" className={cn("col-start-2 -col-end-1 row-start-2 wrap-anywhere text-small role-subtle", className)} {...props} />
));
ToastDescription.displayName = "ToastDescription";

export interface ToastActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** What a screen reader says in place of the button's words: how to do the same in another way. */
  altText: string;
  /** Put the button's look on the one element inside it, such as a link. */
  asChild?: boolean;
}

/** The one thing a toast may offer to do. A press does it and closes the toast. */
export const ToastAction = React.forwardRef<HTMLButtonElement, ToastActionProps>(({ altText, className, onClick, ...props }, ref) => {
  const close = useClose("ToastAction");
  return (
    <Button
      ref={ref}
      type={props.asChild ? undefined : "button"}
      variant="secondary"
      size="sm"
      data-8gn1-toast-action=""
      data-toast-alt={altText}
      className={cn("col-start-3 row-start-1 max-sm:group-data-tight/toast:col-start-2 max-sm:group-data-tight/toast:-col-end-1 max-sm:group-data-tight/toast:row-start-3 max-sm:group-data-tight/toast:mt-2 max-sm:group-data-tight/toast:justify-self-end", className)}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) close();
      }}
    />
  );
});
ToastAction.displayName = "ToastAction";

export interface ToastCloseProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Use the one child element as the button that closes, instead of a plain button around it. */
  asChild?: boolean;
}

export const ToastClose = React.forwardRef<HTMLButtonElement, ToastCloseProps>(({ asChild, className, onClick, ...props }, ref) => {
  const close = useClose("ToastClose");
  const Part = asChild ? Slot : "button";
  return (
    <Part
      ref={ref as React.Ref<never>}
      type="button"
      data-8gn1-toast-close=""
      className={cn("col-start-4 row-start-1 -ml-1", className)}
      {...props}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) close();
      }}
    />
  );
});
ToastClose.displayName = "ToastClose";
