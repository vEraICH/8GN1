"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/cn";
import { hearClose, show, takeOver } from "../../lib/modal";
import { Slot } from "../../lib/slot";
import { useBoth } from "../../lib/top-layer";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";
import { isPhone, useMedia, usePhone } from "../../lib/use-phone";
import { Button, type ButtonProps } from "../button/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu/dropdown-menu";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "../popover/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip/tooltip";
import { InShellBar } from "./in-shell-bar";
import { ENTRY, LINE, fit, same, unfit, type Over } from "./top-row";

/* The frame of an app. The design is docs/design/0.2.0-shell.md.

   Whether the navigation is folded is one attribute on the frame, `data-nav-folded`: "true", "false", or "auto" when
   nobody has said. "Auto" is worked out by the stylesheet, from the width of the window, and not by code. So a page that
   a server drew stands right before any code has run, and nothing jumps when it does.

   A frame without a `ShellNav` is worked out by the stylesheet too, with `:has()`, for the same reason: on a server the
   frame is drawn before anybody knows what is in it. It sees a navigation at any depth, also inside a `Density`. No code
   decides how anything looks here: the attribute `nav=none` follows when the code has run, and nothing is drawn by it.

   What a folded navigation does not show stays in the page for a screen reader. The name of a place is always its own
   words, folded or not, and never a second copy of them.

   The top frame's row shows what fits, and the rest is behind "More": see top-row.ts. A server cannot measure, so what it
   draws is one row that hides what runs out of it, with the account held at the far end. A place that has left the row
   stays where it is, unseen, and draws a copy of itself into the panel of "More" while that is open. So a client's own
   components, their data and what they stand in are the same there.

   On a phone the navigation is a drawer, on the browser's own `dialog`, opened by our own call. It is the same navigation
   and not a second one: the `nav` always stands inside the dialog, which has no box of its own at a desk. */

/** Under `lg` the navigation starts folded. Said as `lg` says it, so that code and stylesheet always agree. */
const NARROW_QUERY = "not all and (min-width: 64rem)";

/** Each for a navigation that was folded, and for one that folds by itself. A phone never folds it. */
const FOLDED = {
  width: "sm:group-data-[nav-folded=true]/shell:w-13 sm:max-lg:group-data-[nav-folded=auto]/shell:w-13",
  unseen: "sm:group-data-[nav-folded=true]/shell:sr-only sm:max-lg:group-data-[nav-folded=auto]/shell:sr-only",
  only: "hidden sm:group-data-[nav-folded=true]/shell:block sm:max-lg:group-data-[nav-folded=auto]/shell:block",
  gone: "sm:group-data-[nav-folded=true]/shell:hidden sm:max-lg:group-data-[nav-folded=auto]/shell:hidden",
};

/** The top frame's row. Only for a window that is no phone: a phone has the drawer. */
const ROW = {
  nav: "group/nav relative flex h-12 min-w-0 flex-row items-center gap-1 overflow-hidden whitespace-nowrap border-b border-border bg-sidebar px-2.5 has-[[data-8gn1-shell-nav-footer]]:pe-0 sm:col-start-1 sm:row-start-1 *:shrink-0 [&_[data-8gn1-shell-over]:not([data-8gn1-shell-entry])]:hidden",
  /** A place that can leave the row, or a section. It is as wide as its words, up to a measure. When it has left, it is
   *  not seen and takes no room. `fixed`, so that it cannot make the row wider. */
  entry: "w-max max-w-60 shrink-0 data-8gn1-shell-over:invisible data-8gn1-shell-over:fixed data-8gn1-shell-over:start-0 data-8gn1-shell-over:top-0 group-data-[squeezed]/nav:min-w-20 group-data-[squeezed]/nav:shrink",
  /** Cut only when nothing else can leave the row: the group the current place is in. */
  gives: "group-data-[squeezed]/nav:min-w-0 group-data-[squeezed]/nav:shrink",
  /** A panel under the row. The row is at the top of the window, so in a low one the panel ends above its edge. */
  panel: "max-h-[min(80dvh,calc(100dvh-4rem))] max-w-72 overflow-y-auto",
  /** And the two ends, which give way long before the current place does. */
  ends: "group-data-[squeezed]/nav:min-w-0 group-data-[squeezed]/nav:shrink-8",
};

/** A section says in `data-open` whether its places are shown: "true", "false", or "auto" when nobody has said. "Auto" is
 *  open when the current place is inside, and the stylesheet works that out, so a page from a server does not move. */
const SECTION = {
  places:
    "invisible grid-rows-[0fr] group-data-[open=true]/section:visible group-data-[open=true]/section:grid-rows-[1fr] " +
    "group-[[data-open=auto]:has([aria-current=page])]/section:visible group-[[data-open=auto]:has([aria-current=page])]/section:grid-rows-[1fr]",
  arrow: "rotate-[calc(var(--mirror)*-90deg)] group-data-[open=true]/section:rotate-0 group-[[data-open=auto]:has([aria-current=page])]/section:rotate-0",
  /** The current place is inside and cannot be seen: the section is closed, or the navigation is folded. */
  holds:
    "group-[[data-open=false]:has([aria-current=page])]/section:text-accent-text " +
    "sm:group-data-[nav-folded=true]/shell:group-has-[[aria-current=page]]/section:text-accent-text " +
    "sm:max-lg:group-data-[nav-folded=auto]/shell:group-has-[[aria-current=page]]/section:text-accent-text",
};

/* The current place is told by a fill and a colour, and forced colours take both away. There a bar marks it: at the start
   of a place in a list, along the bottom of one in the row, where a bar at the start would read as the line between two
   groups. */
const MARK = {
  list: "forced-colors:before:absolute forced-colors:before:inset-y-1 forced-colors:before:start-0",
  row: "forced-colors:before:absolute forced-colors:before:inset-x-2 forced-colors:before:bottom-0",
  current: { list: "forced-colors:before:border-s-4", row: "forced-colors:before:border-b-4" },
  /** On the button of a section, when the current place is inside and cannot be seen: the same three cases as `SECTION.holds`. */
  holds: {
    list:
      "forced-colors:group-[[data-open=false]:has([aria-current=page])]/section:before:border-s-4 " +
      "forced-colors:sm:group-data-[nav-folded=true]/shell:group-has-[[aria-current=page]]/section:before:border-s-4 " +
      "forced-colors:sm:max-lg:group-data-[nav-folded=auto]/shell:group-has-[[aria-current=page]]/section:before:border-s-4",
    row: "forced-colors:group-has-[[aria-current=page]]/section:before:border-b-4",
  },
};

/** For a control that only a phone shows. The stylesheet decides, so that nothing jumps when a page from a server wakes up.
 *  Where no stylesheet is, as in a client's own tests, it is not there. */
const PHONE_ONLY = { style: { display: "none" }, className: "hidden max-sm:inline-flex!" };

/** On a phone, without a navigation, the actions have a row of their own: the product and the trail need the first. */
const OWN_ROW = "max-sm:[[data-8gn1-shell]:not(:has([data-8gn1-shell-nav]))_&]:basis-full max-sm:[[data-8gn1-shell]:not(:has([data-8gn1-shell-nav]))_&]:justify-end";

/** Only in a frame that has a navigation. Not as `group-has-…/shell`: Firefox and WebKit do not draw that again when an app
 *  adds the navigation later. */
const WITH_NAV = {
  button: "sm:[[data-8gn1-shell]:has([data-8gn1-shell-nav])_&]:inline-flex",
  bar: "[[data-8gn1-shell]:has([data-8gn1-shell-nav])_&]:ps-2",
  menu: "hidden max-sm:self-start max-sm:[[data-8gn1-shell]:has([data-8gn1-shell-nav])_&]:inline-flex!",
  stays: "max-sm:[[data-8gn1-shell]:has([data-8gn1-shell-nav])_&]:sticky max-sm:top-0 max-sm:z-20",
};

/** A value that a part may ask for by itself. If the frame told them all, everything in it would hear of it, and React 18
 *  then throws away what is still waiting for its code, with what a person has written there. */
interface Kept<T = boolean> {
  get: () => T;
  set: (value: T) => void;
  hear: (tell: () => void) => () => void;
  first: () => T;
}
function newKept<T = boolean>(first: T): Kept<T> {
  let now = first;
  const all = new Set<() => void>();
  return {
    get: () => now,
    set: (value) => {
      now = value;
      for (const tell of [...all]) tell();
    },
    hear: (tell) => {
      all.add(tell);
      return () => void all.delete(tell);
    },
    first: () => first,
  };
}
const useKept = <T,>(kept: Kept<T>) => React.useSyncExternalStore(kept.hear, kept.get, kept.first);

interface ShellState {
  /** There is a navigation in the frame. */
  hasNav: Kept;
  /** Whether it is folded, when somebody has said. */
  said: boolean | undefined;
  /** The navigation is a row above the page, and not a column beside it. */
  top: boolean;
  fold: (folded: boolean) => void;
  words: { fold: string; open: string; close: string; more: string; moreActions: string };
  /** The navigation is open as a drawer, on a phone. */
  drawer: Kept;
  dialog: React.RefObject<HTMLDialogElement | null>;
  menuButton: React.RefObject<HTMLButtonElement | null>;
  /** What had the focus last, in the navigation or on the bar's own buttons. */
  lost: React.RefObject<HTMLElement | null>;
  main: React.RefObject<HTMLElement | null>;
  mainId: string;
  setMainId: (id: string | undefined) => void;
}
const ShellContext = React.createContext<ShellState | null>(null);
function useShell(part: string): ShellState {
  const context = React.useContext(ShellContext);
  if (!context) throw new Error(`<${part}> must be inside <Shell>.`);
  return context;
}

/** The navigation shows icons only, on this screen, now. Each part asks the window itself. If the frame did, all in it would
 *  hear of the width when a page from a server wakes up, and React 18 then draws anew what is still waiting for its code:
 *  the navigation would leave the page for a moment. */
function useFolded(said: boolean | undefined): boolean {
  const narrow = useMedia(NARROW_QUERY);
  const phone = usePhone();
  return !phone && (said ?? narrow);
}

export interface ShellProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The frame: where the navigation stands. `side` is a column beside the page, `top` a row above it. Without a `ShellNav` it says nothing. */
  nav?: "side" | "top";
  /** Whether the navigation shows icons only, when you keep the state yourself. Use it with `onNavFoldedChange`. */
  navFolded?: boolean;
  /** Whether it is folded at first, when `Shell` keeps the state. Without it, it is open in a wide window and folded in a narrower one. */
  defaultNavFolded?: boolean;
  /** Called when the person folds or opens the navigation. */
  onNavFoldedChange?: (folded: boolean) => void;
  /** The words of the link that leads past the navigation to the page. */
  skipLabel?: string;
  /** The words of the button that opens a folded navigation, and of the menu button on a phone. */
  openNavLabel?: string;
  /** The words of the button that closes the navigation on a phone. */
  closeNavLabel?: string;
  /** The words of the button that folds an open one. */
  foldNavLabel?: string;
  /** The words of the button that holds this page's other actions on a phone. */
  moreActionsLabel?: string;
  /** In the top frame, the words of the button that holds the places that do not fit in the row. */
  moreLabel?: string;
}

export const Shell = React.forwardRef<HTMLDivElement, ShellProps>(
  (
    {
      className,
      nav = "side",
      navFolded,
      defaultNavFolded,
      onNavFoldedChange,
      skipLabel = "Skip to content",
      openNavLabel = "Open the navigation",
      closeNavLabel = "Close the navigation",
      foldNavLabel = "Fold the navigation",
      moreActionsLabel = "More actions",
      moreLabel = "More",
      children,
      ...props
    },
    ref,
  ) => {
    const [own, setOwn] = React.useState(defaultNavFolded);
    const top = nav === "top";
    // A row is never folded.
    const said = top ? false : (navFolded ?? own);
    const frame = React.useRef<HTMLDivElement | null>(null);
    // Only for the frame's own attribute. It looks in the page, because a navigation that a server drew is there before its
    // code is.
    const [{ hasNav, drawer }] = React.useState(() => ({ hasNav: newKept(true), drawer: newKept(false) }));
    const withNav = useKept(hasNav);
    useClientLayoutEffect(() => hasNav.set(!!frame.current!.querySelector("[data-8gn1-shell-nav]")), [hasNav]);
    const main = React.useRef<HTMLElement | null>(null);
    const dialog = React.useRef<HTMLDialogElement | null>(null);
    const menuButton = React.useRef<HTMLButtonElement | null>(null);
    const lost = React.useRef<HTMLElement | null>(null);
    const ownId = React.useId();
    const [givenId, setMainId] = React.useState<string>();
    const mainId = givenId ?? ownId;
    const state = React.useMemo<ShellState>(
      () => ({
        hasNav,
        said,
        top,
        fold: (folded) => {
          if (navFolded === undefined) setOwn(folded);
          onNavFoldedChange?.(folded);
        },
        words: { fold: foldNavLabel, open: openNavLabel, close: closeNavLabel, more: moreLabel, moreActions: moreActionsLabel },
        drawer,
        dialog,
        menuButton,
        lost,
        main,
        mainId,
        setMainId,
      }),
      [said, top, navFolded, onNavFoldedChange, foldNavLabel, openNavLabel, closeNavLabel, moreLabel, moreActionsLabel, hasNav, drawer, mainId],
    );
    return (
      <ShellContext.Provider value={state}>
        <div
          ref={useBoth(frame, ref)}
          data-8gn1-shell={`nav=${withNav ? nav : "none"}`}
          data-nav-folded={said ?? "auto"}
          className={cn(
            // On a phone it is an ordinary page: the bar, which stays in sight where it holds the menu button, and the page under it.
            "group/shell relative flex min-h-dvh flex-col bg-surface text-body role-default",
            top ? "sm:grid sm:h-dvh sm:grid-cols-[minmax(0,1fr)] sm:grid-rows-[auto_auto_minmax(0,1fr)]" : "sm:grid sm:h-dvh sm:grid-cols-[auto_minmax(0,1fr)] sm:grid-rows-[auto_minmax(0,1fr)]",
            // On paper there is no window to scroll in: the frame is as tall as what is in it, and only the page is printed.
            "print:block print:h-auto print:min-h-0",
            className,
          )}
          {...props}
        >
          <a
            href={`#${mainId}`}
            onClick={(event) => {
              if (!main.current) return;
              // The address stays as it is: an app may keep its own place after the `#`.
              event.preventDefault();
              main.current.focus({ preventScroll: true });
              main.current.scrollIntoView?.();
            }}
            className="absolute start-2 top-2 z-50 inline-flex items-center border border-border bg-surface px-3 font-medium shadow-overlay control-md corner-sm focus-ring not-focus:sr-only print:hidden"
          >
            {skipLabel}
          </a>
          {children}
        </div>
      </ShellContext.Provider>
    );
  },
);
Shell.displayName = "Shell";

/** The tooltip of a control that shows only an icon. A screen reader hears the control's own name, so the tooltip is kept
 *  from it: it would say the same words again. It is always there and only opens when it may: a control that is wrapped
 *  and unwrapped would be made anew, and would lose the focus. */
function NameTip({ words, side, on, describedBy, children }: { words: React.ReactNode; side: "right" | "bottom"; on: boolean; describedBy?: string; children: React.ReactElement }) {
  const [open, setOpen] = React.useState(false);
  if (open && !on) setOpen(false);
  return (
    <Tooltip open={open && on} onOpenChange={(next) => setOpen(next && on)}>
      <TooltipTrigger asChild aria-describedby={describedBy}>
        {children}
      </TooltipTrigger>
      <TooltipContent side={side} aria-hidden="true">
        {words}
      </TooltipContent>
    </Tooltip>
  );
}

/** What is drawn inside a link. With `asChild` the link is the client's, and its own words are what is drawn. */
function dress(asChild: boolean, children: React.ReactNode, draw: (words: React.ReactNode) => React.ReactNode) {
  if (!asChild) return draw(children);
  if (!React.isValidElement<{ children?: React.ReactNode }>(children)) return children;
  return React.cloneElement(children, undefined, draw(children.props.children));
}

/** Stands for a mark that was not given, so that a folded navigation never shows an empty place. */
function firstLetter(words: React.ReactNode): string {
  const text = React.Children.toArray(words).find((part) => typeof part === "string" || typeof part === "number");
  return Array.from(String(text ?? "").trim())[0] ?? "·";
}

export interface ShellNavProps extends React.HTMLAttributes<HTMLElement> {
  /** The navigation's name for a screen reader, such as "Main". */
  label: string;
}

/** The navigation is a row: the top frame, in a window that is no phone. Each part asks the window itself, as in `useFolded`. */
function useRow(part: string): boolean {
  const { top } = useShell(part);
  const phone = usePhone();
  return top && !phone;
}

/** What the parts of one navigation share for the top frame's row. */
interface RowState {
  /** The places that have left the row. */
  over: Kept<readonly Over[]>;
  /** Where each of them draws its copy, while "More" is open. */
  slots: Kept<ReadonlyMap<string, HTMLElement>>;
  /** "More" is open. */
  more: Kept;
  /** For the copies in the panel. */
  inMore: InSection;
}
function newRowState(): RowState {
  const more = newKept(false);
  return {
    over: newKept<readonly Over[]>([]),
    slots: newKept<ReadonlyMap<string, HTMLElement>>(new Map()),
    more,
    inMore: {
      close: (event) => {
        // It opens something of its own, beside itself: the panel waits. Not for a dialog. The browser takes the panel away
        // for one, and Safari does not say so: then the next press on "More" would do nothing.
        const opens = event.currentTarget.getAttribute("aria-haspopup");
        if (!opens || opens === "dialog") more.set(false);
      },
    },
  };
}
const RowContext = React.createContext<RowState | null>(null);
/** The foot says where "More" stands: in front of it. */
const SlotForMore = React.createContext<((el: HTMLElement | null) => void) | null>(null);
/** In the foot, which never leaves the row. */
const AtEnd = React.createContext(false);

const hearNothing = () => () => {};

/** For a place or a section that stands in the row and can leave it: its name there, and where its copy goes. */
function useEntry(can: boolean) {
  const row = React.useContext(RowContext);
  const id = React.useId();
  const hear = row?.slots.hear ?? hearNothing;
  const slot = React.useSyncExternalStore(hear, () => (can && row ? (row.slots.get().get(id) ?? null) : null), () => null);
  const hidden = React.useSyncExternalStore(row?.over.hear ?? hearNothing, () => Boolean(can && row?.over.get().some((one) => one.id === id)), () => false);
  return can && row ? { id, slot, hidden, inMore: row.inMore } : null;
}

/** Keeps the row to what fits: measures it when it is drawn, when its own size or one of its parts' changes, when a place
 *  comes or goes or becomes the current one, and when a font has come. */
function useFit(nav: React.RefObject<HTMLElement | null>, row: boolean, state: RowState) {
  useClientLayoutEffect(() => {
    if (!row) return;
    const el = nav.current!;
    let done = false;
    const measure = () => {
      if (done) return;
      const over = fit(el);
      if (!same(over, state.over.get())) state.over.set(over);
    };
    const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    const watch = () => {
      sizes?.disconnect();
      sizes?.observe(el);
      // Also what the app has put there of its own, such as a picture that comes late. Not the room that is left over.
      for (const part of el.querySelectorAll(`:scope > :not([aria-hidden]), [data-8gn1-shell-nav-group] > *, [${ENTRY}], [data-8gn1-shell-more]`)) sizes?.observe(part);
    };
    const changes = new MutationObserver((all) => {
      // What happens inside a panel changes nothing in the row.
      if (all.every((one) => (one.target instanceof Element ? one.target : one.target.parentElement)?.closest("[data-8gn1-popover-content]"))) return;
      watch();
      measure();
    });
    watch();
    changes.observe(el, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["aria-current"] });
    measure();
    void el.ownerDocument.fonts?.ready.then(measure);
    return () => {
      done = true;
      sizes?.disconnect();
      changes.disconnect();
      unfit(el);
      state.over.set([]);
    };
  }, [nav, row, state]);
}

/** "More", at the end of the row, and its panel: the places that have left, under the headings they had. */
function More({ state }: { state: RowState }) {
  const { words } = useShell("ShellNav");
  const open = useKept(state.more);
  const over = useKept(state.over);
  const refs = React.useRef(new Map<string, (el: HTMLElement | null) => void>());
  const slot = (id: string) => {
    let ref = refs.current.get(id);
    if (!ref) {
      ref = (el) => {
        const all = new Map(state.slots.get());
        if (el) all.set(id, el);
        else all.delete(id);
        state.slots.set(all);
      };
      refs.current.set(id, ref);
    }
    return ref;
  };
  const nothing = !over.length;
  React.useEffect(() => {
    if (nothing) state.more.set(false);
  }, [nothing, state]);
  React.useEffect(() => () => state.more.set(false), [state]);
  // The app may take from its list the place that has the focus in the panel. Then the focus stays in the panel.
  const box = React.useRef<HTMLDivElement>(null);
  const held = React.useRef(false);
  useClientLayoutEffect(() => {
    const el = box.current;
    if (el && held.current && el.ownerDocument.activeElement === el.ownerDocument.body) el.focus({ preventScroll: true });
  }, [over]);
  // Places that follow each other under one heading stand in one group. A group keeps its key while places come and go at
  // its start: else React would build it anew, and take the focus from what is in it.
  const runs: { key: string; group: string | null; ids: string[] }[] = [];
  for (const { id, group } of over) {
    const last = runs.at(-1);
    if (last && last.group === group) last.ids.push(id);
    else runs.push({ key: `${runs.filter((run) => run.group === group).length}:${group ?? ""}`, group, ids: [id] });
  }
  return (
    <Popover open={open} onOpenChange={state.more.set}>
      <PopoverTrigger
        aria-haspopup={undefined}
        data-8gn1-shell-more=""
        className="hidden items-center gap-2 px-2 role-default corner-sm control-md focus-ring-inside group-data-[more]/nav:flex hover:bg-hover active:bg-active"
      >
        {words.more}
        <Arrow className={cn(open && "rotate-180")} />
      </PopoverTrigger>
      <PopoverContent
        ref={box}
        onFocus={() => (held.current = true)}
        onBlur={(event) => {
          // Not when what had it is taken away: then nothing gets it.
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) held.current = false;
        }}
        side="bottom"
        align="start"
        role="group"
        aria-label={words.more}
        data-8gn1-shell-more-panel=""
        className={ROW.panel}
      >
        <div className="flex flex-col gap-0.5">
          {runs.map(({ key, group, ids }) => (
            <div key={key} {...(group !== null && { role: "group", "aria-label": group })} className="flex flex-col gap-0.5">
              {group === null ? null : <PanelHeading>{group}</PanelHeading>}
              {ids.map((id) => (
                <div key={id} ref={slot(id)} className="flex flex-col" />
              ))}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

const PanelHeading = ({ children, id }: { children: React.ReactNode; id?: string }) => (
  <div id={id} aria-hidden={id ? undefined : true} className="flex h-7 items-center px-2">
    <span className="truncate text-caption role-subtle">{children}</span>
  </div>
);

const Arrow = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={cn("ms-auto size-3 shrink-0 text-muted transition-[rotate] duration-[var(--duration-move)] ease-in-out", className)}>
    <path d="m5 9 7 7 7-7" />
  </svg>
);

/* The navigation is one box that scrolls, with the mark and the account held at its two ends. So the parts need no
   sorting, and a client may keep each in a component of its own. In the top frame it is one row. */
export const ShellNav = React.forwardRef<HTMLElement, ShellNavProps>(({ className, label, children, ...props }, ref) => {
  const { hasNav } = useShell("ShellNav");
  const row = useRow("ShellNav");
  useClientLayoutEffect(() => {
    hasNav.set(true);
    return () => hasNav.set(false);
  }, [hasNav]);
  const own = React.useRef<HTMLElement | null>(null);
  const [state] = React.useState(newRowState);
  // Where "More" goes: into the foot's slot, or else (null) after the last place. Not said yet, it is not drawn, so that it
  // is never drawn in one place and then moved to the other. A foot has said so before this effect runs.
  const [end, setEnd] = React.useState<HTMLElement | null>();
  useClientLayoutEffect(() => setEnd((was) => was ?? null), []);
  useFit(own, row, state);
  return (
    <Drawer label={label}>
      <nav
        ref={useBoth(own, ref)}
        aria-label={label}
        data-8gn1-shell-nav=""
        className={cn(
          row
            ? ROW.nav
            : [
                "relative flex min-w-0 flex-col gap-0.5 overflow-x-hidden overflow-y-auto overscroll-contain border-e border-border bg-sidebar px-2.5 scroll-pt-14 *:shrink-0 [&>:last-child:not([data-8gn1-shell-nav-footer])]:mb-2",
                "max-sm:h-full",
                // It scrolls, so Firefox makes it a stop of the Tab key: the ring is inside it.
                "focus-ring-inside",
                "sm:col-start-1 sm:row-span-full sm:w-60 sm:transition-[width] sm:duration-[var(--duration-move)] sm:ease-in-out",
                FOLDED.width,
              ],
          className,
        )}
        {...props}
      >
        <RowContext.Provider value={state}>
          <SlotForMore.Provider value={setEnd}>{children}</SlotForMore.Provider>
        </RowContext.Provider>
        {/* In the foot's place when there is a foot, so that the Tab key meets "More" before the account. */}
        {!row || end === undefined ? null : end ? createPortal(<More state={state} />, end) : <More state={state} />}
      </nav>
    </Drawer>
  );
});
ShellNav.displayName = "ShellNav";

/** What takes the person somewhere, or does something and is done. A button that opens a menu or a panel is neither, and one
 *  that opens a dialog is done: the drawer would only stand behind it. */
const CHOICE = [
  "a[href]",
  '[data-8gn1-shell-nav-item]:not([aria-haspopup]:not([aria-haspopup="dialog"]), [data-8gn1-popover-trigger])',
  '[role="menuitem"]:not([aria-disabled])',
].join();

/** A person who taps twice means one thing. The second tap falls on what has come to lie there, and must not press it. */
function takeOnce({ detail, clientX: x, clientY: y, target }: MouseEvent) {
  // Pressed by a key, or by a program that knows no place.
  if (!detail || !(x || y)) return;
  const page = (target as Element).ownerDocument;
  const second = (event: MouseEvent) => {
    if (Math.hypot(event.clientX - x, event.clientY - y) > 24) return;
    event.preventDefault();
    event.stopPropagation();
  };
  // `mousedown` gives the focus, and with it the keyboard of a phone.
  for (const kind of ["mousedown", "click"] as const) page.addEventListener(kind, second, true);
  setTimeout(() => {
    for (const kind of ["mousedown", "click"] as const) page.removeEventListener(kind, second, true);
  }, 400);
}

/** A window over the page that is not the shell's own drawer. */
const WINDOW = "dialog[open]:not([data-8gn1-shell-drawer])";

/** The button of the section that this stands in. It is there when its places are not. */
const sectionButton = (el: Element | null | undefined) => el?.closest("[data-8gn1-shell-nav-section]")?.querySelector<HTMLElement>("[data-8gn1-popover-trigger]");

/** When the window becomes wide or narrow, Chromium may take the focus from what is hidden now before we hear of it. So what
 *  loses the focus because it is hidden is remembered. What a person leaves is not. `phone` is what we have heard last: if
 *  the window says something else, it is changing, and what is about to be hidden may still have a box. */
const remembers = (lost: ShellState["lost"], phone: boolean) => ({
  onFocus: (event: React.FocusEvent<HTMLElement>) => {
    // Not what lies elsewhere in the page, as a dialog that a place has opened.
    if (!event.currentTarget.contains(event.target)) return;
    // The panel of a section leaves the page when the window becomes narrow, and so does the panel of "More".
    const more = event.target.closest("[data-8gn1-shell-more-panel]") && event.target.closest("[data-8gn1-shell-nav]")?.querySelector<HTMLElement>("[data-8gn1-shell-more]");
    lost.current = sectionButton(event.target.closest("[data-8gn1-shell-nav-section] > [data-8gn1-popover-content]")) ?? more ?? event.target;
  },
  onBlur: (event: React.FocusEvent<HTMLElement>) => {
    if (event.target.getClientRects().length && isPhone() === phone) lost.current = null;
  },
});

function shut(el: HTMLDialogElement, drawer: Kept) {
  if (typeof el.close === "function") el.close();
  else el.removeAttribute("open");
  drawer.set(false);
}

/** The dialog around the navigation. At a desk neither it nor the panel in it has a box, and it is no dialog for anybody.
 *  On a phone it covers the window: the panel slides in from the start, and what is beside the panel dims the page. What
 *  every window over the page needs is in lib/modal.ts. */
function Drawer({ label, children }: { label: string; children: React.ReactNode }) {
  const { drawer, dialog, menuButton, lost, words } = useShell("ShellNav");
  const open = useKept(drawer);
  const phone = usePhone();
  const panel = React.useRef<HTMLDivElement>(null);

  const close = React.useCallback(
    (press?: MouseEvent) => {
      if (press) takeOnce(press);
      shut(dialog.current!, drawer);
      // At once, so that a page that moves the focus after this keeps it. Safari gives a pressed button no focus, and so it
      // has none to give back.
      menuButton.current?.focus({ preventScroll: true });
    },
    [dialog, menuButton, drawer],
  );

  useClientLayoutEffect(() => {
    if (!open) return;
    const el = dialog.current!;
    show(el, null);
    const release = takeOver(el, panel.current!);
    const deaf = hearClose(el, { open: drawer.get, box: () => panel.current!, close, closed: close });
    // To the drawer and not to its first button, which would wear a ring that nobody asked for. The Tab key goes on from here.
    panel.current!.focus({ preventScroll: true });
    // In the middle, because the mark and the account lie over the two ends.
    el.querySelector('[aria-current="page"]')?.scrollIntoView?.({ block: "center" });
    return () => {
      deaf();
      release();
    };
  }, [open, dialog, drawer, close]);
  // A navigation that goes while it is open comes back closed.
  useClientLayoutEffect(() => () => drawer.set(false), [drawer]);

  return (
    <dialog
      ref={dialog}
      role={open ? "dialog" : "presentation"}
      aria-label={open ? label : undefined}
      data-8gn1-shell-drawer=""
      {...remembers(lost, phone)}
      // The browser hides a dialog that is not open. At a desk this one is seen, and where there is no stylesheet too.
      // Said as a class as well: a strict content policy throws away a style that a server wrote.
      style={{ display: "contents" }}
      className={cn(
        "group/drawer text-inherit sm:contents! backdrop:bg-transparent max-sm:not-open:hidden! max-sm:open:block!",
        "max-sm:fixed max-sm:inset-0 max-sm:z-50 max-sm:m-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:overflow-hidden max-sm:border-0 max-sm:bg-transparent max-sm:p-0",
        "max-sm:not-open:pointer-events-none max-sm:open:bg-black/55 max-sm:starting:open:bg-transparent",
        // Safari's engine puts the focus on the drawer itself when the Tab key comes round: its ring is inside the window.
        "max-sm:focus-ring-inside",
        "max-sm:transition-[display,overlay,background-color] max-sm:transition-discrete max-sm:duration-[var(--duration-move)] max-sm:ease-out",
        // Over the display this element sets itself, open or not.
        "print:hidden! print:open:hidden!",
      )}
      onClick={(event) => {
        if (!open || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const choice = (event.target as Element).closest(CHOICE);
        if (choice && event.currentTarget.contains(choice)) close(event.nativeEvent);
      }}
    >
      {/* The strip left beside the drawer gives way when the person's text is very large, so that the names still fit. */}
      <div
        ref={panel}
        tabIndex={open ? -1 : undefined}
        className={cn(
          "contents outline-none max-sm:relative max-sm:block max-sm:h-full max-sm:w-72 max-sm:max-w-[calc(100%-min(--spacing(12),16.5vw))] max-sm:shadow-overlay",
          "[--away:calc(var(--mirror)*-100%)] max-sm:translate-x-(--away) max-sm:group-open/drawer:translate-x-0 max-sm:starting:group-open/drawer:translate-x-(--away)",
          "max-sm:transition-[translate] max-sm:duration-[var(--duration-move)] max-sm:ease-out",
        )}
      >
        <Button variant="ghost" iconOnly aria-label={words.close} onClick={(event) => close(event.nativeEvent)} style={PHONE_ONLY.style} className={cn("absolute end-2 top-2 z-20", PHONE_ONLY.className)}>
          <svg {...stroke}>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </Button>
        {children}
      </div>
    </dialog>
  );
}

/** From edge to edge of the navigation, which has room at its sides. */
const EDGE_TO_EDGE = "-mx-2.5 w-[calc(100%+--spacing(5))]";

export interface ShellBrandProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** The product's name. */
  name: string;
  /** The product's mark: an element, or the address of a picture. */
  logo?: React.ReactNode;
  /** The address of the app's first page. Without one the brand is not a link. */
  href?: string;
  /** Put the brand on the one element inside it, such as your framework's own link. */
  asChild?: boolean;
}

export const ShellBrand = React.forwardRef<HTMLAnchorElement, ShellBrandProps>(({ className, name, logo, asChild = false, children, ...props }, ref) => {
  const inBar = React.useContext(InShellBar);
  const row = useRow("ShellBrand") && !inBar;
  const Comp = (asChild ? Slot : props.href === undefined ? "div" : "a") as "a";
  return (
    <Comp
      ref={ref}
      data-8gn1-shell-brand=""
      className={cn(
        "flex items-center gap-2",
        // In the bar a thin line stands between the product and the page: a border, which forced colours keep. On a phone it
        // leaves the step back room beside it, and is as tall as a finger needs. At a desk a long name gives way to the
        // trail and the actions, down to the mark.
        row
          ? ["me-3 max-w-60 shrink-0 corner-sm px-1 control-md focus-ring-inside", ROW.ends]
          : inBar
          ? "relative me-4 min-w-6 corner-sm focus-ring after:absolute after:-end-3 after:h-4 after:border-s after:border-border-strong max-sm:-my-2.5 max-sm:max-w-3/5 max-sm:self-start max-sm:py-2.5 sm:max-w-2/5 " +
            // On a phone its box reaches above the window by the room a finger needs. With the keyboard on it the box is as
            // high as its words, and the margin keeps them where they are: so the ring has its room.
            "max-sm:focus-visible:-my-0.5 max-sm:focus-visible:py-0.5"
          : ["sticky top-0 z-10 mb-1 h-12 bg-sidebar px-3.5 focus-ring-inside max-sm:pe-12", EDGE_TO_EDGE],
        className,
      )}
      {...props}
    >
      {dress(asChild, children, () => (
        <>
          <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center *:max-h-full *:max-w-full">
            {typeof logo === "string" ? <img src={logo} alt="" /> : (logo ?? <span className="font-display role-strong">{firstLetter(name)}</span>)}
          </span>
          <span className={cn("truncate font-display role-strong", !inBar && FOLDED.unseen)}>{name}</span>
        </>
      ))}
    </Comp>
  );
});
ShellBrand.displayName = "ShellBrand";

export interface ShellNavGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The heading over the places. */
  label: string;
}

export const ShellNavGroup = React.forwardRef<HTMLDivElement, ShellNavGroupProps>(({ className, label, children, ...props }, ref) => {
  const row = useRow("ShellNavGroup");
  const id = React.useId();
  return (
    <div
      ref={ref}
      role="group"
      aria-labelledby={id}
      data-8gn1-shell-nav-group=""
      // In the row it is not `relative`: a place that leaves must not stay inside it.
      className={cn(row ? ["flex shrink-0 flex-row items-center gap-1", ROW.gives] : "relative flex w-full min-w-0 flex-col gap-0.5 *:shrink-0 not-first:mt-2", className)}
      {...props}
    >
      {/* Folded, the line stands where the words stood, so the icons below it do not move. In the row a short line stands
          before the group's places. */}
      <div {...{ [LINE]: "" }} className={row ? "flex shrink-0 items-center" : "flex h-7 w-full items-center px-2"}>
        <span id={id} className={cn("truncate text-caption role-subtle", row ? "sr-only" : FOLDED.unseen)}>
          {label}
        </span>
        <span aria-hidden="true" className={row ? "mx-1 h-4 border-s border-border-strong" : cn("h-px w-full bg-border-strong forced-line", FOLDED.only)} />
      </div>
      {children}
    </div>
  );
});
ShellNavGroup.displayName = "ShellNavGroup";

/** Where a place inside a section stands: in the navigation, or in the panel of a folded one. */
interface InSection {
  /** This place was there and has become the current one. */
  enter?: () => void;
  /** A place in the panel was pressed. */
  close?: (event: React.MouseEvent) => void;
}
const SectionContext = React.createContext<InSection | null>(null);

/** One of our triggers stands around this place, such as a menu's or a tooltip's. It works through the ref and the id. */
const hasTrigger = (props: object) => Object.keys(props).some((name) => name === "aria-haspopup" || /^data-8gn1-.+-trigger$/.test(name));

/** The same without its `id`, and without the ref that React 19 keeps here. They leave the set: an `undefined` would win over
 *  what the child has by itself. */
function nameless<P extends object>(props: P): P {
  const rest = { ...props } as Record<string, unknown>;
  delete rest.id;
  delete rest.ref;
  return rest as P;
}

export interface ShellNavItemProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** The address of the place. With `asChild` your own link has it. */
  href?: string;
  /** The person is at this place. At most one is. */
  current?: boolean;
  /** A small drawing before the words. It is all that a folded navigation shows. Inside a `ShellNavSection` it is not drawn. */
  icon?: React.ReactNode;
  /** A count or a word at the end of the place, such as how many are waiting. */
  badge?: React.ReactNode;
  /** Put the place's look on the one element inside it, such as your framework's own link. */
  asChild?: boolean;
}

export const ShellNavItem = React.forwardRef<HTMLAnchorElement, ShellNavItemProps>((given, ref) => {
  const { className, current = false, icon, badge, asChild = false, children, onClick, ...props } = given;
  const folded = useFolded(useShell("ShellNavItem").said);
  const row = useRow("ShellNavItem");
  const section = React.useContext(SectionContext);
  const atEnd = React.useContext(AtEnd);
  // The panel of a `Popover` stands in the page beside its button. Behind "More" it would be opened from a copy that goes
  // away in that moment. So such a place stays in the row.
  const stays = atEnd || "data-8gn1-popover-trigger" in props;
  const entry = useEntry(row && !section && !stays);
  const enter = section?.enter;
  const was = React.useRef(current);
  useClientLayoutEffect(() => {
    // A place that is drawn again, or comes late, has not become it: what the person closed stays closed.
    if (current && !was.current) enter?.();
    was.current = current;
  }, [current, enter]);
  /** The panel shows a copy of the place. Your ref and your id keep to the one that stays. */
  const copy = Boolean(section?.close);
  const bare = copy && !hasTrigger(props);
  const child = copy && asChild && React.isValidElement<object>(children) ? React.createElement(children.type, { ...nameless(children.props), key: children.key }) : children;
  /** What a folded navigation does not show. In a section nothing is folded: there the places go as a whole. */
  const unseen = !section && FOLDED.unseen;
  const Comp = (asChild ? Slot : "a") as "a";
  const words = asChild && React.isValidElement<{ children?: React.ReactNode }>(children) ? children.props.children : children;
  const hasBadge = badge !== undefined && badge !== null && badge !== false && badge !== "";
  const place = (
    <NameTip
      side="right"
      on={folded && !section}
      describedBy={props["aria-describedby"]}
      words={
        <span className="flex gap-2">
          {words}
          {hasBadge ? <span className="tabular-nums">{badge}</span> : null}
        </span>
      }
    >
      <Comp
        ref={bare ? undefined : ref}
        aria-current={current ? "page" : undefined}
        {...(entry && { [ENTRY]: entry.id })}
        data-8gn1-shell-nav-item={current ? "current" : ""}
        className={cn(
          "relative flex w-full min-w-0 max-w-full items-center gap-2 px-2 whitespace-nowrap corner-sm control-md",
          // What opens cuts off what is outside it, also a ring.
          section ? "focus-ring-inside" : "focus-ring",
          // As tall as a finger needs, also without `Density`.
          "max-sm:control-lg max-sm:min-h-12",
          // Under the section's name, which stands after an icon.
          section?.enter && "ps-8",
          current ? "bg-accent-bg font-medium text-accent-text" : "role-default hover:bg-hover active:bg-active",
          current && (row && !section ? [MARK.row, MARK.current.row] : [MARK.list, MARK.current.list]),
          // What the row cuts off, it cuts off with the ring around it.
          row && !section && ["w-auto focus-ring-inside", entry && ROW.entry, stays && ["max-w-60", !atEnd && "shrink-0"]],
          className,
        )}
        {...(bare ? nameless(props) : props)}
        onClick={(event) => {
          onClick?.(event);
          // Also when a router has prevented the event: that is how it goes to a page without loading it.
          section?.close?.(event);
        }}
      >
        {dress(asChild, child, (own) => (
          <>
            {/* The row draws no icons. The account at its end keeps its own. */}
            {section || (row && !atEnd) ? null : <Mark icon={icon} words={own} className={!current && "text-muted"} />}
            <span className={cn("truncate", unseen)}>{own}</span>
            {hasBadge ? " " : null}
            {/* In a list the count stands at the far end of its line. In the row a place is as wide as its words, and the
                count stands by its name: with more room between them it reads as the next place's. */}
            {hasBadge ? <span className={cn("shrink-0 text-small tabular-nums", (!row || section) && "ms-auto ps-2", !current && "text-muted", unseen)}>{badge}</span> : null}
          </>
        ))}
      </Comp>
    </NameTip>
  );
  if (!row || section || stays) return place;
  return (
    <>
      {place}
      {entry?.slot
        ? createPortal(
            <SectionContext.Provider value={entry.inMore}>
              <ShellNavItem {...given} ref={ref} />
            </SectionContext.Provider>,
            entry.slot,
          )
        : null}
    </>
  );
});
ShellNavItem.displayName = "ShellNavItem";

/** The mark before the words: the icon, or in a folded navigation the first letter. */
const Mark = ({ icon, words, className }: { icon: React.ReactNode; words: React.ReactNode; className?: string | false }) =>
  icon ? (
    <span aria-hidden="true" className={cn("flex size-4 shrink-0 items-center justify-center *:shrink-0 [&_svg]:size-4 [&_svg]:shrink-0", className)}>
      {icon}
    </span>
  ) : (
    <span aria-hidden="true" className={cn("w-4 shrink-0 text-center", FOLDED.only)}>
      {firstLetter(words)}
    </span>
  );

export interface ShellNavSectionProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The section's name: one or two words. */
  label: string;
  /** A small drawing before the name. It is all that a folded navigation shows. */
  icon?: React.ReactNode;
  /** Whether it is open at first, when the section keeps the state. Without it, it is open when the current place is inside. */
  defaultOpen?: boolean;
  /** Whether it is open, when you keep the state yourself. Use it with `onOpenChange`. */
  open?: boolean;
  /** Called when the person opens or closes it. */
  onOpenChange?: (open: boolean) => void;
}

/* One button and its places. In an open navigation the places stand under it. In a folded one the button opens a small
   panel beside it, with a copy of them. Those in the navigation stay in the page then, and are not drawn: from them the
   stylesheet knows that the current place is inside.
   To a screen reader both are the same: a button that is open or closed, and a group of links with its name. */
export const ShellNavSection = React.forwardRef<HTMLDivElement, ShellNavSectionProps>(
  ({ className, label, icon, defaultOpen, open: controlled, onOpenChange, children, ...props }, ref) => {
    const folded = useFolded(useShell("ShellNavSection").said);
    const row = useRow("ShellNavSection");
    // The foot never leaves the row, whatever stands in it.
    const atEnd = React.useContext(AtEnd);
    const entry = useEntry(row && !atEnd);
    /** Its places are in a small panel, and not under its name. */
    const flat = folded || row;
    const id = React.useId();
    const root = React.useRef<HTMLDivElement | null>(null);
    const [own, setOwn] = React.useState(defaultOpen);
    const said = controlled ?? own;
    const [panel, setPanel] = React.useState(false);
    // Also when it has left the row: its places are behind "More" then.
    if (panel && (!flat || entry?.hidden)) setPanel(false);

    // It opens when the person comes to a place inside, and then stays open: a navigation that closes a section behind
    // the person moves the places under the pointer.
    const inNav = React.useMemo<InSection>(() => ({ enter: () => setOwn(true) }), []);
    /** A press has chosen a place, and the focus is back on the button. Safari takes that for the keyboard's. */
    const [chosen, setChosen] = React.useState(false);
    // The app has put the focus into the page itself. Then nothing came back here, and the name is said the next time.
    React.useEffect(() => {
      if (chosen && !root.current!.contains(root.current!.ownerDocument.activeElement)) setChosen(false);
    }, [chosen]);
    const inPanel = React.useMemo<InSection>(
      () => ({
        close: (event) => {
          // It opens something of its own, beside itself. The panel waits.
          if (event.currentTarget.hasAttribute("aria-haspopup")) return;
          setChosen(event.detail > 0);
          setPanel(false);
        },
      }),
      [],
    );
    // Nobody has said yet, so the stylesheet opens the section when the current place is inside. The button must say the
    // same. It looks in the page: places from a server are there before their code, others come late, and some links mark themselves.
    const unsaid = said === undefined;
    useClientLayoutEffect(() => {
      if (!unsaid) return;
      const look = () => {
        if (root.current?.querySelector("[aria-current=page]")) setOwn(true);
      };
      look();
      const watch = new MutationObserver(look);
      watch.observe(root.current!, { subtree: true, childList: true, attributeFilter: ["aria-current"] });
      return () => watch.disconnect();
    }, [unsaid]);

    const open = said ?? false;
    const toggle = () => {
      if (controlled === undefined) setOwn(!open);
      onOpenChange?.(!open);
    };
    return (
      <div
        ref={useBoth(root, ref)}
        data-8gn1-shell-nav-section=""
        data-open={said ?? "auto"}
        {...(entry && { [ENTRY]: entry.id })}
        className={cn("group/section relative flex w-full min-w-0 flex-col", row && ROW.entry, className)}
        {...props}
      >
        <Popover open={flat && panel} onOpenChange={setPanel}>
          <NameTip words={label} side="right" on={folded && !panel && !chosen}>
            <PopoverTrigger
              id={`${id}-name`}
              aria-haspopup={undefined}
              {...(!flat && { "aria-expanded": open, "aria-controls": `${id}-places` })}
              className={cn(
                "relative flex w-full min-w-0 items-center gap-2 px-2 text-start whitespace-nowrap role-default corner-sm control-md focus-ring hover:bg-hover active:bg-active max-sm:control-lg max-sm:min-h-12",
                SECTION.holds,
                row && "focus-ring-inside group-has-[[aria-current=page]]/section:text-accent-text",
                row ? [MARK.row, MARK.holds.row] : [MARK.list, MARK.holds.list],
              )}
              onClick={(event) => {
                if (flat) return;
                // It opens here, and not in a panel.
                event.preventDefault();
                toggle();
              }}
              onBlur={() => setChosen(false)}
              onPointerEnter={() => setChosen(false)}
              // Enter that is still held down when it has pressed a place in the panel: the focus is back here by then.
              onKeyDown={(event) => {
                if (event.repeat && event.key === "Enter") event.preventDefault();
              }}
            >
              {/* As wide as the navigation, so the panel stands beside that and not on its line. */}
              <PopoverAnchor asChild>
                <span aria-hidden="true" className={cn("pointer-events-none absolute inset-y-0", row ? "inset-x-0" : "-inset-x-2.5")} />
              </PopoverAnchor>
              {row ? null : <Mark icon={icon} words={label} className={cn("text-muted", SECTION.holds)} />}
              <span className={cn("truncate", FOLDED.unseen)}>{label}</span>
              <Arrow className={cn(row ? panel && "rotate-180" : SECTION.arrow, FOLDED.gone)} />
            </PopoverTrigger>
          </NameTip>
          <PopoverContent side={row ? "bottom" : "right"} align="start" role="group" aria-labelledby={`${id}-panel`} className={row ? ROW.panel : "max-h-4/5 max-w-72 overflow-y-auto"}>
            <PanelHeading id={`${id}-panel`}>{label}</PanelHeading>
            <SectionContext.Provider value={inPanel}>
              <div className="flex flex-col gap-0.5">{children}</div>
            </SectionContext.Provider>
          </PopoverContent>
        </Popover>
        <div
          id={`${id}-places`}
          role="group"
          aria-labelledby={`${id}-name`}
          className={row ? "hidden" : cn("grid transition-[grid-template-rows,visibility] duration-[var(--duration-move)] ease-in-out", SECTION.places, FOLDED.gone)}
        >
          <div className="min-h-0 overflow-clip">
            <SectionContext.Provider value={inNav}>
              <div className="flex flex-col gap-0.5 pt-0.5 *:shrink-0">{children}</div>
            </SectionContext.Provider>
          </div>
        </div>
        {/* Behind "More" it is a heading with its places under it. */}
        {entry?.slot
          ? createPortal(
              <div role="group" aria-labelledby={`${id}-more`} className="flex flex-col gap-0.5">
                <PanelHeading id={`${id}-more`}>{label}</PanelHeading>
                <SectionContext.Provider value={entry.inMore}>{children}</SectionContext.Provider>
              </div>,
              entry.slot,
            )
          : null}
      </div>
    );
  },
);
ShellNavSection.displayName = "ShellNavSection";

export const ShellNavFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, children, ...props }, ref) => {
  const row = useRow("ShellNavFooter");
  const { top } = useShell("ShellNavFooter");
  const slotForMore = React.useContext(SlotForMore);
  const own = React.useRef<HTMLDivElement | null>(null);
  // It lies over the end of a long navigation. A place that takes the focus must stop above it, so the navigation is told
  // how tall it is. This moves nothing.
  useClientLayoutEffect(() => {
    const el = own.current!;
    const nav = el.closest<HTMLElement>("[data-8gn1-shell-nav]");
    if (!nav || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => void (nav.style.scrollPaddingBottom = `${el.offsetHeight}px`));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <>
      {/* "More" comes here, right after the last place in the row. */}
      {top ? <div ref={slotForMore} className="contents" /> : null}
      {/* Pushes the foot down in a short navigation, and keeps the last place off its line in a long one. In the row it
          pushes the foot to the far end. */}
      <div aria-hidden="true" className={row ? "flex-1 shrink!" : "min-h-2 flex-1"} />
      <div
        ref={useBoth(own, ref)}
        data-8gn1-shell-nav-footer=""
        className={cn(
          row
            ? // Held at the far end also before the row has been measured, over what runs out of it. The room at the edge is
              // the foot's own and not the row's: else letters are seen there, beside it.
              ["sticky end-0 z-10 flex h-full shrink-0 flex-row items-center gap-1 bg-sidebar ps-2 pe-2.5", ROW.ends]
            : ["sticky bottom-0 z-10 flex min-w-0 flex-col gap-0.5 border-t border-border bg-sidebar px-2.5 pt-2 pb-4", EDGE_TO_EDGE],
          className,
        )}
        {...props}
      >
        <AtEnd.Provider value={true}>{children}</AtEnd.Provider>
      </div>
    </>
  );
});
ShellNavFooter.displayName = "ShellNavFooter";

const stroke = { viewBox: "0 0 24 24", "aria-hidden": true, fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const FoldIcon = () => (
  <svg {...stroke} className="mirrored">
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <path d="M9 4v16" />
  </svg>
);

export const ShellBar = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(({ className, children, ...props }, ref) => {
  const { said, top, fold, words, hasNav, drawer, dialog, menuButton, lost } = useShell("ShellBar");
  const folded = useFolded(said);
  const own = React.useRef<HTMLElement | null>(null);
  const foldButton = React.useRef<HTMLButtonElement | null>(null);
  // On a phone the bar lies over the page while it scrolls, if it stays in sight. What takes the focus must stop below it.
  const phone = usePhone();
  const lies = useKept(hasNav) && phone;
  useClientLayoutEffect(() => {
    if (!lies || typeof ResizeObserver === "undefined") return;
    const bar = own.current!;
    const page = bar.ownerDocument.documentElement;
    const was = page.style.scrollPaddingTop;
    const watch = new ResizeObserver(() => void (page.style.scrollPaddingTop = `${bar.offsetHeight}px`));
    watch.observe(bar);
    return () => {
      watch.disconnect();
      page.style.scrollPaddingTop = was;
    };
  }, [lies]);
  // The window became wide or narrow, or the phone was turned. What had the focus may be gone: then its neighbour gets it.
  const kept = remembers(lost, phone);
  useClientLayoutEffect(() => {
    const box = dialog.current;
    const page = own.current!.ownerDocument;
    const had = page.activeElement === page.body ? lost.current : (page.activeElement as HTMLElement | null);
    const inside = !!box?.contains(had);
    const opened = drawer.get();
    if (phone) {
      // "More" and its panel are not in the drawer: they go away altogether.
      if (!opened && had && (inside || had === foldButton.current || had.matches("[data-8gn1-shell-more]"))) menuButton.current?.focus({ preventScroll: true });
      return;
    }
    if (opened) shut(box!, drawer);
    if (!inside && had !== menuButton.current) return;
    // A desk does not show the menu button, nor the drawer's own panel and its button.
    const gone = had === menuButton.current || had!.matches("[data-8gn1-shell-drawer] > *, [data-8gn1-shell-drawer] > * > button");
    const seen = (folded && sectionButton(had)) || had;
    if (!top) {
      (gone ? foldButton.current : seen)?.focus({ preventScroll: true });
      return;
    }
    // The top frame has no fold button: the focus goes to the current place, or to the first link. A place in a section is
    // not seen in the row, so its section takes it. What goes behind "More" is moved on by the row.
    const nav = own.current!.closest("[data-8gn1-shell]")?.querySelector("[data-8gn1-shell-nav]");
    const to = gone ? (nav?.querySelector<HTMLElement>('[aria-current="page"]') ?? nav?.querySelector<HTMLElement>("a[href]")) : had;
    (sectionButton(to) ?? to)?.focus({ preventScroll: true });
  }, [phone, folded, top, drawer, dialog, menuButton, lost]);
  // A window that was opened from the navigation sends the focus back there. Where the width has changed under it, that
  // may be hidden by then, and the focus stays on the page. So what of the navigation had the focus last is noted, with
  // the name of its section, until the focus or a press goes elsewhere in the page. A press counts by itself: Safari
  // gives a pressed button no focus.
  const from = React.useRef<{ it: Element; name: HTMLElement | null | undefined } | null>(null);
  useClientLayoutEffect(() => {
    const page = own.current!.ownerDocument;
    const note = (event: Event) => {
      const at = event.target;
      // In a window it has not gone elsewhere yet. A press that a test tells the document itself is nowhere.
      if (!(at instanceof Element) || at.closest(WINDOW)) return;
      const it = at.closest("a[href], button") ?? at;
      // A place pressed in the drawer shuts it, and the focus is on the menu button before the window opens. The place is
      // still what opened it. A desk does not show that button.
      if (it === menuButton.current) from.current ??= { it, name: null };
      else from.current = dialog.current?.contains(it) ? { it, name: sectionButton(it) } : null;
    };
    // Heard on the way down, before the press opens anything.
    for (const kind of ["focusin", "click"]) page.addEventListener(kind, note, true);
    return () => {
      for (const kind of ["focusin", "click"]) page.removeEventListener(kind, note, true);
    };
  }, [dialog, menuButton]);
  useClientLayoutEffect(() => {
    const page = own.current!.ownerDocument;
    if (!from.current || !page.querySelector(WINDOW)) return;
    const watch = new MutationObserver(() => {
      if (page.querySelector(WINDOW)) return;
      watch.disconnect();
      const was = from.current;
      const has = page.activeElement!;
      // Lost on the page, or left on what is not drawn: the browser's own dialog, shut, keeps it until the next picture.
      if (!was || (has !== page.body && has.getClientRects().length)) return;
      // A phone has the menu button for it. That is said by the width, and not by what has a box: the drawer is still drawn
      // while it moves out. At a desk each is tried in turn, and what is hidden takes no focus.
      const nav = dialog.current?.querySelector<HTMLElement>("[data-8gn1-shell-nav]");
      const desk = [(folded && was.name) || (was.it as HTMLElement), was.name, foldButton.current, nav?.querySelector<HTMLElement>('[aria-current="page"]'), nav?.querySelector<HTMLElement>("a[href]")];
      for (const to of phone ? [menuButton.current] : desk) {
        to?.focus({ preventScroll: true });
        if (page.activeElement === to) return;
      }
    });
    watch.observe(page.body, { subtree: true, childList: true, attributeFilter: ["open"] });
    return () => watch.disconnect();
  }, [phone, folded, dialog, menuButton]);
  const says = folded ? words.open : words.fold;
  return (
    <header
      ref={useBoth(own, ref)}
      data-8gn1-shell-bar=""
      className={cn(
        "flex min-h-12 min-w-0 flex-wrap content-center items-center gap-2 border-b border-border bg-surface px-4 py-2",
        "sm:relative sm:h-12 sm:flex-nowrap sm:py-0",
        top ? "sm:col-start-1 sm:row-start-2" : ["sm:col-start-2 sm:row-start-1", WITH_NAV.bar],
        WITH_NAV.stays,
        "print:hidden",
        className,
      )}
      {...props}
    >
      <Button
        ref={menuButton}
        variant="ghost"
        iconOnly
        aria-label={words.open}
        aria-haspopup="dialog"
        aria-expanded={useKept(drawer)}
        {...kept}
        onClick={(event) => {
          takeOnce(event.nativeEvent);
          drawer.set(true);
        }}
        style={PHONE_ONLY.style}
        className={WITH_NAV.menu}
      >
        <svg {...stroke}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </Button>
      {top ? null : (
        <NameTip words={says} side="bottom" on>
          <Button ref={foldButton} {...kept} variant="ghost" iconOnly aria-label={says} onClick={() => fold(!folded)} className={cn("hidden", WITH_NAV.button)}>
            <FoldIcon />
          </Button>
        </NameTip>
      )}
      <InShellBar.Provider value={true}>{children}</InShellBar.Provider>
    </header>
  );
});
ShellBar.displayName = "ShellBar";

type Action = React.ReactElement<ButtonProps>;

/** Goes into the menu on a phone: a `Button` that is not the main one, and that has a name to be called by there. */
const folds = (child: React.ReactNode): child is Action =>
  React.isValidElement<ButtonProps>(child) && child.type === Button && (child.props.variant ?? "primary") !== "primary" && (!child.props.iconOnly || !!child.props["aria-label"]);

/** An action as an entry of the menu. A link is a link here too. For everything else the entry presses `inBar`, the button that
 *  stands unseen in the bar: a form is sent, a file is chosen and a dialog is opened just as at a desk. */
function Entry({ action, inBar, close }: { action: Action; inBar: () => HTMLElement | null | undefined; close: () => void }) {
  const { variant, iconOnly, asChild, disabled, loading, onClick, children, "aria-label": name } = action.props;
  const own = asChild && React.isValidElement<{ children?: React.ReactNode }>(children) ? children : null;
  // Only the page knows what a component of the app's own draws.
  const [there] = React.useState(inBar);
  const link = own && (there ? there.matches("a") : typeof own.type !== "string" || own.type === "a");
  const words = own ? own.props.children : children;
  const drawn = (
    <>
      {/* A file field in a label is no word. A component may write its words itself. */}
      {link ? words : words === undefined && !iconOnly ? there?.textContent : React.Children.toArray(words).filter((part) => !React.isValidElement(part) || part.type !== "input")}
      {iconOnly ? <span>{name}</span> : null}
    </>
  );
  const all = {
    variant: variant === "destructive" ? ("destructive" as const) : undefined,
    disabled: disabled || (loading && !asChild),
    "aria-label": iconOnly ? undefined : name,
    className: "[&_svg]:size-4 [&_svg]:shrink-0",
  };
  if (!link) {
    return (
      <DropdownMenuItem {...all} onSelect={() => inBar()?.click()}>
        {drawn}
      </DropdownMenuItem>
    );
  }
  return (
    <DropdownMenuItem
      {...all}
      asChild
      onClick={(event) => {
        (onClick as unknown as React.MouseEventHandler<HTMLDivElement> | undefined)?.(event);
        // A router's link stops the browser's own way there. The person has chosen all the same.
        close();
      }}
    >
      {/* Its id and its ref belong to the one in the bar. */}
      {React.cloneElement(own as React.ReactElement<Record<string, unknown>>, { id: undefined, ref: null }, drawn)}
    </DropdownMenuItem>
  );
}

export const ShellActions = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, children, ...props }, ref) => {
  const { words } = useShell("ShellActions");
  const phone = usePhone();
  const [open, setOpen] = React.useState(false);
  const own = React.useRef<HTMLDivElement | null>(null);
  const all = React.Children.toArray(children);
  const actions = all.filter(folds);
  const last = actions.at(-1);
  const more = (
    <DropdownMenu key="more" open={open && phone} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" iconOnly aria-label={words.moreActions} {...PHONE_ONLY}>
          <svg {...stroke} strokeWidth={3}>
            <path d="M5 12h.01M12 12h.01M19 12h.01" />
          </svg>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map((action, i) => (
          <Entry key={action.key} action={action} inBar={() => own.current?.querySelector<HTMLElement>(`[data-8gn1-shell-action="${i}"]`)} close={() => setOpen(false)} />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
  return (
    // The page's title is never in here, nor in a dialog that an action opens.
    <InShellBar.Provider value={false}>
      <div ref={useBoth(own, ref)} data-8gn1-shell-actions="" className={cn("ms-auto flex items-center gap-2 max-sm:flex-wrap max-sm:self-start sm:shrink-0", OWN_ROW, className)} {...props}>
        {all.flatMap((child): React.ReactNode[] => {
          if (!folds(child)) return [child];
          const inBar = React.cloneElement(child as React.ReactElement<Record<string, unknown>>, {
            className: cn(child.props.className, "max-sm:hidden"),
            "data-8gn1-shell-action": actions.indexOf(child),
          });
          return child === last ? [inBar, more] : [inBar];
        })}
      </div>
    </InShellBar.Provider>
  );
});
ShellActions.displayName = "ShellActions";

/** The page of an app scrolls inside `main`, so `main` follows the rule for parts that scroll
 *  (docs/conventions/parts-that-scroll.md): it is a stop of the Tab key while it can scroll. It keeps its role and needs no
 *  name. While it cannot, it still takes the focus that the link "Skip to content" brings. Set on the element itself, so
 *  that nothing in the app's page is drawn again. A `tabIndex` of the app's own stands. */
function useScrollStop(ref: React.RefObject<HTMLElement | null>, own: number | undefined) {
  useClientLayoutEffect(() => {
    const el = ref.current!;
    // Written here too: React writes only what has changed since it last drew, and knows nothing of what is written below.
    if (own !== undefined) return el.setAttribute("tabindex", String(own));
    const look = () => {
      const style = getComputedStyle(el);
      const can = (overflow: string, all: number, seen: number) => (overflow === "auto" || overflow === "scroll") && all > seen + 1;
      const over = can(style.overflowY, el.scrollHeight, el.clientHeight) || can(style.overflowX, el.scrollWidth, el.clientWidth);
      // Only what differs is written: the watch below hears of every write, also of the same value.
      const index = over ? "0" : "-1";
      if (el.getAttribute("tabindex") !== index) el.setAttribute("tabindex", index);
      el.toggleAttribute("data-8gn1-scroll-stop", over);
    };
    const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(look);
    // The page and what lies in it. A `Density`, or another part with no box of its own, is looked through.
    const watch = (box: Element) => {
      sizes?.observe(box);
      for (const child of box.children) getComputedStyle(child).display === "contents" ? watch(child) : sizes?.observe(child);
    };
    // Once a frame, however often the page changes.
    let waits = 0;
    const soon = () => {
      waits ||= requestAnimationFrame(() => {
        waits = 0;
        watch(el);
        look();
      });
    };
    const changes = new MutationObserver(soon);
    look();
    watch(el);
    changes.observe(el, { subtree: true, childList: true, characterData: true, attributes: true });
    // A picture that arrives, or a part that has grown to its height, may change no box that is watched.
    const later = ["load", "transitionend", "animationend"];
    for (const name of later) el.addEventListener(name, soon, true);
    return () => {
      cancelAnimationFrame(waits);
      sizes?.disconnect();
      changes.disconnect();
      for (const name of later) el.removeEventListener(name, soon, true);
      el.removeAttribute("data-8gn1-scroll-stop");
    };
  }, [ref, own]);
}

export const ShellMain = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(({ className, id, tabIndex, ...props }, ref) => {
  const { main, mainId, setMainId, top } = useShell("ShellMain");
  useClientLayoutEffect(() => {
    setMainId(id);
    return () => setMainId(undefined);
  }, [id, setMainId]);
  useScrollStop(main, tabIndex);
  return (
    <main
      ref={useBoth(main, ref)}
      id={id ?? mainId}
      // The link "Skip to content" brings the focus here. The Tab key stops here only while the page can scroll.
      tabIndex={tabIndex ?? -1}
      data-8gn1-shell-main=""
      className={cn(
        "relative min-w-0 flex-1 p-4 focus-ring-inside sm:overflow-y-auto sm:p-6 print:overflow-visible print:p-0",
        top ? "sm:col-start-1 sm:row-start-3" : "sm:col-start-2 sm:row-start-2",
        className,
      )}
      {...props}
    />
  );
});
ShellMain.displayName = "ShellMain";

/* What an app shows before its shell is there. It needs nothing around it: no Shell and no TooltipProvider. */
export interface ShellSplashProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The address of the product's logo. */
  logoSrc: string;
  /** The product's name. */
  label: string;
}

export const ShellSplash = React.forwardRef<HTMLDivElement, ShellSplashProps>(({ logoSrc, label, className, ...props }, ref) => (
  <div
    ref={ref}
    role="status"
    aria-label={`${label} loading`}
    data-8gn1-shell-splash=""
    className={cn("grid min-h-dvh place-items-center bg-background", className)}
    {...props}
  >
    <img src={logoSrc} alt={label} className="h-16 w-auto animate-splash-pulse select-none" />
  </div>
));
ShellSplash.displayName = "ShellSplash";
