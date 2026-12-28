"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { Slot } from "../../lib/slot";
import { shown, useBoth } from "../../lib/top-layer";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";
import { useMedia, usePhone } from "../../lib/use-phone";
import { Button, type ButtonProps } from "../button/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip/tooltip";
import { InShellBar } from "./in-shell-bar";

/* The frame of an app. The design is docs/design/0.2.0-shell.md.

   Whether the navigation is folded is one attribute on the frame, `data-nav-folded`: "true", "false", or "auto" when
   nobody has said. "Auto" is worked out by the stylesheet, from the width of the window, and not by code. So a page that
   a server drew stands right before any code has run, and nothing jumps when it does.

   A frame without a `ShellNav` is worked out by the stylesheet too, with `:has()`, for the same reason: on a server the
   frame is drawn before anybody knows what is in it. It sees a navigation at any depth, also inside a `Density`. No code
   decides how anything looks here: the attribute `nav=none` follows when the code has run, and nothing is drawn by it.

   What a folded navigation does not show stays in the page for a screen reader. The name of a place is always its own
   words, folded or not, and never a second copy of them.

   On a phone the navigation is a drawer, on the browser's own `dialog`, opened by our own call. It is the same navigation
   and not a second one: the `nav` always stands inside the dialog, which has no box of its own at a desk. */

/** Under `lg` the navigation starts folded. Said as `lg` says it, so that code and stylesheet always agree. */
const NARROW_QUERY = "not all and (min-width: 64rem)";

/** Each for a navigation that was folded, and for one that folds by itself. A phone never folds it. */
const FOLDED = {
  width: "sm:group-data-[nav-folded=true]/shell:w-13 sm:max-lg:group-data-[nav-folded=auto]/shell:w-13",
  unseen: "sm:group-data-[nav-folded=true]/shell:sr-only sm:max-lg:group-data-[nav-folded=auto]/shell:sr-only",
  only: "hidden sm:group-data-[nav-folded=true]/shell:block sm:max-lg:group-data-[nav-folded=auto]/shell:block",
};

/** For a control that only a phone shows. The stylesheet decides, so that nothing jumps when a page from a server wakes up.
 *  Where no stylesheet is, as in a client's own tests, it is not there. */
const PHONE_ONLY = { style: { display: "none" }, className: "max-sm:inline-flex!" };

/** On a phone, without a navigation, the actions have a row of their own: the product and the trail need the first. */
const OWN_ROW = "max-sm:group-not-has-[[data-8gn1-shell-nav]]/shell:basis-full max-sm:group-not-has-[[data-8gn1-shell-nav]]/shell:justify-end";

/** Only in a frame that has a navigation. */
const WITH_NAV = {
  button: "sm:group-has-[[data-8gn1-shell-nav]]/shell:inline-flex",
  bar: "group-has-[[data-8gn1-shell-nav]]/shell:ps-2",
  menu: "max-sm:self-start max-sm:group-has-[[data-8gn1-shell-nav]]/shell:inline-flex!",
};

interface ShellState {
  setHasNav: (has: boolean) => void;
  /** Whether it is folded, when somebody has said. */
  said: boolean | undefined;
  fold: (folded: boolean) => void;
  words: { fold: string; open: string; close: string; moreActions: string };
  /** The navigation is open as a drawer, on a phone. */
  drawer: boolean;
  setDrawer: (open: boolean) => void;
  menuButton: React.RefObject<HTMLButtonElement | null>;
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
  /** The frame: where the navigation stands. `side` is a column beside the page. Without a `ShellNav` it says nothing. */
  nav?: "side";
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
      children,
      ...props
    },
    ref,
  ) => {
    const [own, setOwn] = React.useState(defaultNavFolded);
    const said = navFolded ?? own;
    const frame = React.useRef<HTMLDivElement | null>(null);
    // Only for the frame's own attribute. It looks in the page, because a navigation that a server drew is there before its
    // code is.
    const [hasNav, setHasNav] = React.useState(true);
    useClientLayoutEffect(() => setHasNav(!!frame.current!.querySelector("[data-8gn1-shell-nav]")), []);
    const main = React.useRef<HTMLElement | null>(null);
    const [drawer, setDrawer] = React.useState(false);
    const menuButton = React.useRef<HTMLButtonElement | null>(null);
    const ownId = React.useId();
    const [givenId, setMainId] = React.useState<string>();
    const mainId = givenId ?? ownId;
    const state = React.useMemo<ShellState>(
      () => ({
        setHasNav,
        said,
        fold: (folded) => {
          if (navFolded === undefined) setOwn(folded);
          onNavFoldedChange?.(folded);
        },
        words: { fold: foldNavLabel, open: openNavLabel, close: closeNavLabel, moreActions: moreActionsLabel },
        drawer,
        setDrawer,
        menuButton,
        main,
        mainId,
        setMainId,
      }),
      [said, navFolded, onNavFoldedChange, foldNavLabel, openNavLabel, closeNavLabel, moreActionsLabel, drawer, mainId],
    );
    return (
      <ShellContext.Provider value={state}>
        <div
          ref={useBoth(frame, ref)}
          data-8gn1-shell={`nav=${hasNav ? nav : "none"}`}
          data-nav-folded={said ?? "auto"}
          className={cn(
            // On a phone it is an ordinary page: the bar, which stays in sight, and the page under it.
            "group/shell relative flex min-h-dvh flex-col bg-surface text-body role-default",
            "sm:grid sm:h-dvh sm:grid-cols-[auto_minmax(0,1fr)] sm:grid-rows-[auto_minmax(0,1fr)]",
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
            className="absolute start-2 top-2 z-50 inline-flex items-center border border-border bg-surface px-3 font-medium shadow-overlay control-md corner-sm focus-ring not-focus:sr-only"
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

/* The navigation is one box that scrolls, with the mark and the account held at its two ends. So the parts need no
   sorting, and a client may keep each in a component of its own. */
export const ShellNav = React.forwardRef<HTMLElement, ShellNavProps>(({ className, label, ...props }, ref) => {
  const { setHasNav } = useShell("ShellNav");
  useClientLayoutEffect(() => {
    setHasNav(true);
    return () => setHasNav(false);
  }, [setHasNav]);
  return (
    <Drawer label={label}>
      <nav
        ref={ref}
        aria-label={label}
        data-8gn1-shell-nav=""
        className={cn(
          "relative flex min-w-0 flex-col gap-0.5 overflow-x-hidden overflow-y-auto overscroll-contain border-e border-border bg-sidebar px-2.5 scroll-pt-14 *:shrink-0 [&>:last-child:not([data-8gn1-shell-nav-footer])]:mb-2",
          "max-sm:h-full",
          "sm:col-start-1 sm:row-span-full sm:w-60 sm:transition-[width] sm:duration-[var(--duration-move)] sm:ease-in-out",
          FOLDED.width,
          className,
        )}
        {...props}
      />
    </Drawer>
  );
});
ShellNav.displayName = "ShellNav";

/** What takes the person somewhere, or does something and is done. A button that opens a menu is neither. */
const CHOICE = 'a[href], [data-8gn1-shell-nav-item]:not([aria-haspopup]), [role="menuitem"]:not([aria-disabled])';

/** What the person has opened in the drawer, and closes first. Not what only shows itself. */
const PANEL = '[popover]:not([role="tooltip"], [data-8gn1-hover-card-content], [data-8gn1-toast-viewport])';
const holdsPanel = (el: HTMLElement, which = PANEL) => [...el.querySelectorAll<HTMLElement>(which)].some(shown);

/** The dialog around the navigation. At a desk neither it nor the panel in it has a box, and it is no dialog for anybody.
 *  On a phone it covers the window: the panel slides in from the start, and what is beside the panel dims the page. */
function Drawer({ label, children }: { label: string; children: React.ReactNode }) {
  const { drawer, setDrawer, menuButton, words } = useShell("ShellNav");
  const phone = usePhone();
  const dialog = React.useRef<HTMLDialogElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const pressed = React.useRef<EventTarget | null>(null);
  /** The Escape key that is down closes a panel in the drawer. */
  const escapes = React.useRef(false);

  const close = React.useCallback(() => {
    const el = dialog.current;
    if (el?.open) {
      if (typeof el.close === "function") el.close();
      else el.removeAttribute("open");
    }
    setDrawer(false);
    // At once, so that a page that moves the focus after this keeps it. Safari gives a pressed button no focus, and so it
    // has none to give back.
    menuButton.current?.focus({ preventScroll: true });
  }, [menuButton, setDrawer]);

  useClientLayoutEffect(() => {
    const el = dialog.current!;
    if (!drawer) return;
    const modal = typeof el.showModal === "function";
    const page = el.ownerDocument;
    // Safari up to 18 tells the dialog of the same key that has closed a panel in it. Heard at the window, because a panel
    // lets the key go no further.
    const view = page.defaultView!;
    const down = (event: KeyboardEvent) => void (escapes.current = event.key === "Escape" && holdsPanel(el, '[popover]:not([popover="manual"])'));
    const up = () => void (escapes.current = false);
    view.addEventListener("keydown", down, true);
    view.addEventListener("keyup", up, true);
    const key = (event: KeyboardEvent) => event.key === "Escape" && !event.defaultPrevented && !escapes.current && close();
    if (modal) {
      if (!el.open) el.showModal();
    } else {
      // Without the feature it is a box over the page. Everything in it works.
      el.setAttribute("open", "");
      page.addEventListener("keydown", key);
    }
    // To the drawer and not to its first button, which would wear a ring that nobody asked for. The Tab key goes on from here.
    panel.current!.focus({ preventScroll: true });
    el.querySelector('[aria-current="page"]')?.scrollIntoView?.({ block: "nearest" });
    // The page behind does not scroll.
    const html = page.documentElement;
    const was = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = was;
      up();
      view.removeEventListener("keydown", down, true);
      view.removeEventListener("keyup", up, true);
      page.removeEventListener("keydown", key);
    };
  }, [drawer, close]);

  // The window became wide, or the phone was turned: the navigation stands beside the page again.
  useClientLayoutEffect(() => {
    if (drawer && !phone) close();
  }, [drawer, phone, close]);

  return (
    <dialog
      ref={dialog}
      role={drawer ? "dialog" : "presentation"}
      aria-label={drawer ? label : undefined}
      data-8gn1-shell-drawer=""
      // The browser hides a dialog that is not open. At a desk this one is seen, and where there is no stylesheet too.
      style={{ display: "contents" }}
      className={cn(
        "group/drawer text-inherit backdrop:bg-transparent max-sm:not-open:hidden! max-sm:open:block!",
        "max-sm:fixed max-sm:inset-0 max-sm:z-50 max-sm:m-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:touch-none max-sm:overflow-hidden max-sm:border-0 max-sm:bg-transparent max-sm:p-0",
        "max-sm:not-open:pointer-events-none max-sm:open:bg-black/55 max-sm:starting:open:bg-transparent",
        "max-sm:transition-[display,overlay,background-color] max-sm:transition-discrete max-sm:duration-[var(--duration-move)] max-sm:ease-out",
      )}
      onCancel={(event) => {
        // Also from a file field inside, which says the same.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (!escapes.current) close();
      }}
      // A browser may close it without asking, at the second Escape.
      onClose={(event) => {
        if (drawer && !event.currentTarget.open) close();
      }}
      // One press closes one thing: first what is open in the drawer.
      onPointerDownCapture={(event) => void (pressed.current = holdsPanel(event.currentTarget) ? null : event.target)}
      onClick={(event) => {
        if (!drawer) return;
        const el = event.currentTarget;
        // Beside the panel: a press that starts and ends there.
        if (event.target === el) return pressed.current === el ? close() : undefined;
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const choice = (event.target as Element).closest(CHOICE);
        if (choice && el.contains(choice)) close();
      }}
    >
      <div
        ref={panel}
        tabIndex={drawer ? -1 : undefined}
        className={cn(
          "contents outline-none max-sm:relative max-sm:block max-sm:h-full max-sm:w-72 max-sm:max-w-[calc(100%-(--spacing(12)))] max-sm:touch-pan-y max-sm:shadow-overlay",
          "[--away:-100%] rtl:[--away:100%] max-sm:translate-x-(--away) max-sm:group-open/drawer:translate-x-0 max-sm:starting:group-open/drawer:translate-x-(--away)",
          "max-sm:transition-[translate] max-sm:duration-[var(--duration-move)] max-sm:ease-out",
        )}
      >
        <Button variant="ghost" iconOnly aria-label={words.close} onClick={close} style={PHONE_ONLY.style} className={cn("absolute end-2 top-2 z-20", PHONE_ONLY.className)}>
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
  useShell("ShellBrand");
  const inBar = React.useContext(InShellBar);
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
        inBar
          ? "relative me-4 min-w-6 corner-sm focus-ring after:absolute after:-end-3 after:h-4 after:border-s after:border-border-strong max-sm:-my-2.5 max-sm:max-w-3/5 max-sm:self-start max-sm:py-2.5 sm:max-w-2/5"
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
  useShell("ShellNavGroup");
  const id = React.useId();
  return (
    <div
      ref={ref}
      role="group"
      aria-labelledby={id}
      data-8gn1-shell-nav-group=""
      className={cn("relative flex w-full min-w-0 flex-col gap-0.5 *:shrink-0 not-first:mt-2", className)}
      {...props}
    >
      {/* Folded, the line stands where the words stood, so the icons below it do not move. */}
      <div className="flex h-7 w-full items-center px-2">
        <span id={id} className={cn("truncate text-caption role-subtle", FOLDED.unseen)}>
          {label}
        </span>
        <span aria-hidden="true" className={cn("h-px w-full bg-border-strong", FOLDED.only)} />
      </div>
      {children}
    </div>
  );
});
ShellNavGroup.displayName = "ShellNavGroup";

export interface ShellNavItemProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** The address of the place. With `asChild` your own link has it. */
  href?: string;
  /** The person is at this place. At most one is. */
  current?: boolean;
  /** A small drawing before the words. It is all that a folded navigation shows. */
  icon?: React.ReactNode;
  /** A count or a word at the end of the place, such as how many are waiting. */
  badge?: React.ReactNode;
  /** Put the place's look on the one element inside it, such as your framework's own link. */
  asChild?: boolean;
}

export const ShellNavItem = React.forwardRef<HTMLAnchorElement, ShellNavItemProps>(({ className, current = false, icon, badge, asChild = false, children, ...props }, ref) => {
  const folded = useFolded(useShell("ShellNavItem").said);
  const Comp = (asChild ? Slot : "a") as "a";
  const words = asChild && React.isValidElement<{ children?: React.ReactNode }>(children) ? children.props.children : children;
  const hasBadge = badge !== undefined && badge !== null && badge !== false && badge !== "";
  return (
    <NameTip
      side="right"
      on={folded}
      describedBy={props["aria-describedby"]}
      words={
        <span className="flex gap-2">
          {words}
          {hasBadge ? <span className="tabular-nums">{badge}</span> : null}
        </span>
      }
    >
      <Comp
        ref={ref}
        aria-current={current ? "page" : undefined}
        data-8gn1-shell-nav-item={current ? "current" : ""}
        className={cn(
          "relative flex w-full min-w-0 max-w-full items-center gap-2 px-2 whitespace-nowrap corner-sm control-md focus-ring",
          // As tall as a finger needs, also without `Density`.
          "max-sm:control-lg max-sm:min-h-12",
          current ? "bg-accent-bg font-medium text-accent-text" : "role-default hover:bg-hover active:bg-active",
          className,
        )}
        {...props}
      >
        {dress(asChild, children, (own) => (
          <>
            {icon ? (
              <span aria-hidden="true" className={cn("flex size-4 shrink-0 items-center justify-center *:shrink-0 [&_svg]:size-4 [&_svg]:shrink-0", !current && "text-muted")}>
                {icon}
              </span>
            ) : (
              <span aria-hidden="true" className={cn("w-4 shrink-0 text-center", FOLDED.only)}>
                {firstLetter(own)}
              </span>
            )}
            <span className={cn("truncate", FOLDED.unseen)}>{own}</span>
            {hasBadge ? " " : null}
            {hasBadge ? <span className={cn("ms-auto shrink-0 ps-2 text-small tabular-nums", !current && "text-muted", FOLDED.unseen)}>{badge}</span> : null}
          </>
        ))}
      </Comp>
    </NameTip>
  );
});
ShellNavItem.displayName = "ShellNavItem";

export const ShellNavFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => {
  useShell("ShellNavFooter");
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
      {/* Pushes the foot down in a short navigation, and keeps the last place off its line in a long one. */}
      <div aria-hidden="true" className="min-h-2 flex-1" />
      <div
        ref={useBoth(own, ref)}
        data-8gn1-shell-nav-footer=""
        className={cn(
          "sticky bottom-0 z-10 flex min-w-0 flex-col gap-0.5 border-t border-border bg-sidebar px-2.5 pt-2 pb-4",
          EDGE_TO_EDGE,
          className,
        )}
        {...props}
      />
    </>
  );
});
ShellNavFooter.displayName = "ShellNavFooter";

const stroke = { viewBox: "0 0 24 24", "aria-hidden": true, fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const FoldIcon = () => (
  <svg {...stroke} className="rtl:-scale-x-100">
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <path d="M9 4v16" />
  </svg>
);

export const ShellBar = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(({ className, children, ...props }, ref) => {
  const { said, fold, words, drawer, setDrawer, menuButton } = useShell("ShellBar");
  const folded = useFolded(said);
  const own = React.useRef<HTMLElement | null>(null);
  // On a phone the bar lies over the page while it scrolls. What takes the focus must stop below it.
  const phone = usePhone();
  useClientLayoutEffect(() => {
    if (!phone || typeof ResizeObserver === "undefined") return;
    const bar = own.current!;
    const page = bar.ownerDocument.documentElement;
    const was = page.style.scrollPaddingTop;
    const watch = new ResizeObserver(() => void (page.style.scrollPaddingTop = `${bar.offsetHeight}px`));
    watch.observe(bar);
    return () => {
      watch.disconnect();
      page.style.scrollPaddingTop = was;
    };
  }, [phone]);
  const says = folded ? words.open : words.fold;
  return (
    <header
      ref={useBoth(own, ref)}
      data-8gn1-shell-bar=""
      className={cn(
        "flex min-h-12 min-w-0 flex-wrap content-center items-center gap-2 border-b border-border bg-surface px-4 py-2 max-sm:sticky max-sm:top-0 max-sm:z-20",
        "sm:relative sm:col-start-2 sm:row-start-1 sm:h-12 sm:flex-nowrap sm:py-0",
        WITH_NAV.bar,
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
        aria-expanded={drawer}
        onClick={() => setDrawer(true)}
        style={PHONE_ONLY.style}
        className={WITH_NAV.menu}
      >
        <svg {...stroke}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </Button>
      <NameTip words={says} side="bottom" on>
        <Button variant="ghost" iconOnly aria-label={says} onClick={() => fold(!folded)} className={cn("hidden", WITH_NAV.button)}>
          <FoldIcon />
        </Button>
      </NameTip>
      <InShellBar.Provider value={true}>{children}</InShellBar.Provider>
    </header>
  );
});
ShellBar.displayName = "ShellBar";

type Action = React.ReactElement<ButtonProps>;

/** Goes into the menu on a phone: a `Button` that is not the main one, and that has a name to be called by there. */
const folds = (child: React.ReactNode): child is Action =>
  React.isValidElement<ButtonProps>(child) && child.type === Button && (child.props.variant ?? "primary") !== "primary" && (!child.props.iconOnly || !!child.props["aria-label"]);

/** An action as an entry of the menu. `press` presses the button that stands unseen in the bar, so a form is sent, a dialog
 *  is opened and a handler is called just as at a desk. A link is a link here too. */
function Entry({ action, press }: { action: Action; press: () => void }) {
  const { variant, iconOnly, asChild, disabled, loading, onClick, children, "aria-label": name } = action.props;
  const draw = (own: React.ReactNode) => (
    <>
      {own}
      {iconOnly ? <span>{name}</span> : null}
    </>
  );
  const all = {
    variant: variant === "destructive" ? ("destructive" as const) : undefined,
    disabled: disabled || (loading && !asChild),
    "aria-label": iconOnly ? undefined : name,
    className: "[&_svg]:size-4 [&_svg]:shrink-0",
  };
  if (!asChild || !React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return (
      <DropdownMenuItem {...all} onSelect={press}>
        {draw(children)}
      </DropdownMenuItem>
    );
  }
  return (
    <DropdownMenuItem {...all} asChild onClick={onClick as unknown as React.MouseEventHandler<HTMLDivElement>}>
      {/* Its id and its ref belong to the one in the bar. */}
      {React.cloneElement(children as React.ReactElement<Record<string, unknown>>, { id: undefined, ref: null }, draw(children.props.children))}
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
          <Entry key={action.key} action={action} press={() => own.current?.querySelector<HTMLElement>(`[data-8gn1-shell-action="${i}"]`)?.click()} />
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

export const ShellMain = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(({ className, id, ...props }, ref) => {
  const { main, mainId, setMainId } = useShell("ShellMain");
  useClientLayoutEffect(() => {
    setMainId(id);
    return () => setMainId(undefined);
  }, [id, setMainId]);
  return (
    <main
      ref={useBoth(main, ref)}
      id={id ?? mainId}
      // The link "Skip to content" brings the focus here. The Tab key passes it by.
      tabIndex={-1}
      data-8gn1-shell-main=""
      className={cn(
        "relative min-w-0 flex-1 p-4 focus-ring-inside sm:col-start-2 sm:row-start-2 sm:overflow-y-auto sm:p-6",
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
