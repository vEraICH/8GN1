"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { Slot } from "../../lib/slot";
import { useBoth } from "../../lib/top-layer";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";
import { useMedia, usePhone } from "../../lib/use-phone";
import { Button } from "../button/button";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "../popover/popover";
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
   words, folded or not, and never a second copy of them. */

/** Under `lg` the navigation starts folded. Said as `lg` says it, so that code and stylesheet always agree. */
const NARROW_QUERY = "not all and (min-width: 64rem)";

/** Each for a navigation that was folded, and for one that folds by itself. A phone never folds it. */
const FOLDED = {
  width: "sm:group-data-[nav-folded=true]/shell:w-13 sm:max-lg:group-data-[nav-folded=auto]/shell:w-13",
  unseen: "sm:group-data-[nav-folded=true]/shell:sr-only sm:max-lg:group-data-[nav-folded=auto]/shell:sr-only",
  only: "hidden sm:group-data-[nav-folded=true]/shell:block sm:max-lg:group-data-[nav-folded=auto]/shell:block",
  gone: "sm:group-data-[nav-folded=true]/shell:hidden sm:max-lg:group-data-[nav-folded=auto]/shell:hidden",
};

/** A section says in `data-open` whether its places are shown: "true", "false", or "auto" when nobody has said. "Auto" is
 *  open when the current place is inside, and the stylesheet works that out, so a page from a server does not move. */
const SECTION = {
  places:
    "invisible grid-rows-[0fr] group-data-[open=true]/section:visible group-data-[open=true]/section:grid-rows-[1fr] " +
    "group-[[data-open=auto]:has([aria-current=page])]/section:visible group-[[data-open=auto]:has([aria-current=page])]/section:grid-rows-[1fr]",
  arrow: "-rotate-90 rtl:rotate-90 group-data-[open=true]/section:rotate-0 group-[[data-open=auto]:has([aria-current=page])]/section:rotate-0",
  /** The current place is inside and cannot be seen: the section is closed, or the navigation is folded. */
  holds:
    "group-[[data-open=false]:has([aria-current=page])]/section:text-accent-text " +
    "sm:group-data-[nav-folded=true]/shell:group-has-[[aria-current=page]]/section:text-accent-text " +
    "sm:max-lg:group-data-[nav-folded=auto]/shell:group-has-[[aria-current=page]]/section:text-accent-text",
};

/** On a phone, without a navigation, the actions have a row of their own: the product and the trail need the first. */
const OWN_ROW = "max-sm:group-not-has-[[data-8gn1-shell-nav]]/shell:basis-full max-sm:group-not-has-[[data-8gn1-shell-nav]]/shell:justify-end";

/** Only in a frame that has a navigation. */
const WITH_NAV = {
  button: "sm:group-has-[[data-8gn1-shell-nav]]/shell:inline-flex",
  bar: "sm:group-has-[[data-8gn1-shell-nav]]/shell:ps-2",
};

interface ShellState {
  setHasNav: (has: boolean) => void;
  /** Whether it is folded, when somebody has said. */
  said: boolean | undefined;
  fold: (folded: boolean) => void;
  words: { fold: string; open: string };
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
  /** The words of the button that opens a folded navigation. */
  openNavLabel?: string;
  /** The words of the button that folds an open one. */
  foldNavLabel?: string;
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
      foldNavLabel = "Fold the navigation",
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
        words: { fold: foldNavLabel, open: openNavLabel },
        main,
        mainId,
        setMainId,
      }),
      [said, navFolded, onNavFoldedChange, foldNavLabel, openNavLabel, mainId],
    );
    return (
      <ShellContext.Provider value={state}>
        <div
          ref={useBoth(frame, ref)}
          data-8gn1-shell={`nav=${hasNav ? nav : "none"}`}
          data-nav-folded={said ?? "auto"}
          className={cn(
            // On a phone it is an ordinary page: the navigation, the bar and the page under each other.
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
    <nav
      ref={ref}
      aria-label={label}
      data-8gn1-shell-nav=""
      className={cn(
        "relative flex min-w-0 flex-row flex-wrap gap-0.5 border-b border-border bg-sidebar px-2.5 *:shrink-0 [&>:last-child:not([data-8gn1-shell-nav-footer])]:mb-2",
        "sm:col-start-1 sm:row-span-full sm:w-60 sm:flex-col sm:flex-nowrap sm:overflow-x-hidden sm:overflow-y-auto sm:border-e sm:border-b-0",
        "sm:scroll-pt-14 sm:transition-[width] sm:duration-[var(--duration-move)] sm:ease-in-out",
        FOLDED.width,
        className,
      )}
      {...props}
    />
  );
});
ShellNav.displayName = "ShellNav";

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
          : ["h-12 bg-sidebar px-3.5 focus-ring-inside sm:sticky sm:top-0 sm:z-10 sm:mb-1", EDGE_TO_EDGE],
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
      className={cn("relative flex w-full min-w-0 flex-row flex-wrap gap-0.5 *:shrink-0 sm:not-first:mt-2 sm:flex-col sm:flex-nowrap", className)}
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

export const ShellNavItem = React.forwardRef<HTMLAnchorElement, ShellNavItemProps>(({ className, current = false, icon, badge, asChild = false, children, onClick, ...props }, ref) => {
  const folded = useFolded(useShell("ShellNavItem").said);
  const section = React.useContext(SectionContext);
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
  return (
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
        data-8gn1-shell-nav-item={current ? "current" : ""}
        className={cn(
          "relative flex min-w-0 max-w-full items-center gap-2 px-2 whitespace-nowrap corner-sm control-md",
          // What opens cuts off what is outside it, also a ring.
          section ? "focus-ring-inside" : "focus-ring",
          "max-sm:control-lg sm:w-full",
          // Under the section's name, which stands after an icon.
          section?.enter && "sm:ps-8",
          current ? "bg-accent-bg font-medium text-accent-text" : "role-default hover:bg-hover active:bg-active",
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
            {section ? null : <Mark icon={icon} words={own} className={!current && "text-muted"} />}
            <span className={cn("truncate", unseen)}>{own}</span>
            {hasBadge ? " " : null}
            {hasBadge ? <span className={cn("ms-auto shrink-0 ps-2 text-small tabular-nums", !current && "text-muted", unseen)}>{badge}</span> : null}
          </>
        ))}
      </Comp>
    </NameTip>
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
    const id = React.useId();
    const root = React.useRef<HTMLDivElement | null>(null);
    const [own, setOwn] = React.useState(defaultOpen);
    const said = controlled ?? own;
    const [panel, setPanel] = React.useState(false);
    if (panel && !folded) setPanel(false);

    // It opens when the person comes to a place inside, and then stays open: a navigation that closes a section behind
    // the person moves the places under the pointer.
    const inNav = React.useMemo<InSection>(() => ({ enter: () => setOwn(true) }), []);
    /** A press has chosen a place, and the focus is back on the button. Safari takes that for the keyboard's. */
    const [chosen, setChosen] = React.useState(false);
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
      <div ref={useBoth(root, ref)} data-8gn1-shell-nav-section="" data-open={said ?? "auto"} className={cn("group/section relative flex w-full min-w-0 flex-col", className)} {...props}>
        <Popover open={folded && panel} onOpenChange={setPanel}>
          <NameTip words={label} side="right" on={folded && !panel && !chosen}>
            <PopoverTrigger
              id={`${id}-name`}
              aria-haspopup={undefined}
              {...(!folded && { "aria-expanded": open, "aria-controls": `${id}-places` })}
              className={cn(
                "relative flex w-full min-w-0 items-center gap-2 px-2 text-start whitespace-nowrap role-default corner-sm control-md focus-ring hover:bg-hover active:bg-active max-sm:control-lg",
                SECTION.holds,
              )}
              onClick={(event) => {
                if (folded) return;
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
                <span aria-hidden="true" className="pointer-events-none absolute -inset-x-2.5 inset-y-0" />
              </PopoverAnchor>
              <Mark icon={icon} words={label} className={cn("text-muted", SECTION.holds)} />
              <span className={cn("truncate", FOLDED.unseen)}>{label}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={cn("ms-auto size-3 shrink-0 text-muted transition-[rotate] duration-[var(--duration-move)] ease-in-out", SECTION.arrow, FOLDED.gone)}>
                <path d="m5 9 7 7 7-7" />
              </svg>
            </PopoverTrigger>
          </NameTip>
          <PopoverContent side="right" align="center" role="group" aria-labelledby={`${id}-panel`} className="max-h-4/5 max-w-72 overflow-y-auto">
            <div id={`${id}-panel`} className="flex h-7 items-center px-2">
              <span className="truncate text-caption role-subtle">{label}</span>
            </div>
            <SectionContext.Provider value={inPanel}>
              <div className="flex flex-col gap-0.5">{children}</div>
            </SectionContext.Provider>
          </PopoverContent>
        </Popover>
        <div
          id={`${id}-places`}
          role="group"
          aria-labelledby={`${id}-name`}
          className={cn("grid transition-[grid-template-rows,visibility] duration-[var(--duration-move)] ease-in-out", SECTION.places, FOLDED.gone)}
        >
          <div className="min-h-0 overflow-hidden">
            <SectionContext.Provider value={inNav}>
              <div className="flex flex-row flex-wrap gap-0.5 pt-0.5 *:shrink-0 max-sm:ps-6 sm:flex-col sm:flex-nowrap">{children}</div>
            </SectionContext.Provider>
          </div>
        </div>
      </div>
    );
  },
);
ShellNavSection.displayName = "ShellNavSection";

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
      <div aria-hidden="true" className="hidden min-h-2 flex-1 sm:block" />
      <div
        ref={useBoth(own, ref)}
        data-8gn1-shell-nav-footer=""
        className={cn(
          "flex min-w-0 flex-col gap-0.5 bg-sidebar px-2.5 pt-2 pb-4 sm:sticky sm:bottom-0 sm:z-10 sm:border-t sm:border-border",
          EDGE_TO_EDGE,
          className,
        )}
        {...props}
      />
    </>
  );
});
ShellNavFooter.displayName = "ShellNavFooter";

const FoldIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="rtl:-scale-x-100">
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <path d="M9 4v16" />
  </svg>
);

export const ShellBar = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(({ className, children, ...props }, ref) => {
  const { said, fold, words } = useShell("ShellBar");
  const folded = useFolded(said);
  const says = folded ? words.open : words.fold;
  return (
    <header
      ref={ref}
      data-8gn1-shell-bar=""
      className={cn(
        "relative flex min-h-12 min-w-0 flex-wrap content-center items-center gap-2 border-b border-border bg-surface px-4 py-2",
        "sm:col-start-2 sm:row-start-1 sm:h-12 sm:flex-nowrap sm:py-0",
        WITH_NAV.bar,
        className,
      )}
      {...props}
    >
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

export const ShellActions = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => {
  useShell("ShellActions");
  return (
    // The page's title is never in here, nor in a dialog that an action opens.
    <InShellBar.Provider value={false}>
      <div ref={ref} data-8gn1-shell-actions="" className={cn("ms-auto flex items-center gap-2 max-sm:flex-wrap sm:shrink-0", OWN_ROW, className)} {...props} />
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
