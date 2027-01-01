"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { Slot } from "../../lib/slot";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";
import { Button } from "../button/button";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { InShellBar } from "../shell/in-shell-bar";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip/tooltip";

/* The trail to this page. Which name is current, and where each one leads, the client says.
   - More than four names: the first and the last two stay. The rest are links in a Popover behind three dots. This is
     counted, so a server draws the same row.
   - At a desk the trail is one line. Every name starts from a least: about three letters, and eight for the last one,
     which says where the person is. All grow by the same from there, so a short name is whole first and the long ones
     share what is left. The browser does this without a script.
   - Where not even the leasts have room, names go behind the dots one by one (`useRoom`). Only this is measured.
   - On a phone, outside a Shell, the names go on to a second line, because nobody can rest a finger on a cut name to read the rest of it.
   - In the bar of a Shell the trail is SHORT on a phone, and at every width when the Shell has no navigation: one step back
     and the title. The stylesheet decides it (`SHORT`), so a
     page from a server is right before any code has run.
   - In the bar of a Shell the last name is the page's title: the heading of level 1, in the look of a title.
   - A name that is cut has its full words as a Tooltip. Whether it is cut is asked when the pointer or the keyboard comes. */

/** With more names than this, the middle ones go behind the dots. */
const MOST = 4;

/** Where a name stands: in the row, or in the panel, which closes when a name in it is pressed. `title`: it is the last
 *  one in the row, in the bar of a Shell. */
const PlaceContext = React.createContext<{ close: (() => void) | null; title?: boolean; back?: boolean } | null>(null);
const ROW = { close: null };
const BACK = { close: null, back: true };
const TITLE = { close: null, title: true };

/** What each place in the row starts from. The most is its own words, so a short name leaves the rest to the others. */
const PLACE = "sm:max-w-max sm:grow";
const LEAST = { first: "sm:basis-10", link: "sm:basis-14", last: "sm:shrink-0 sm:basis-24" };

/** THE SHORT TRAIL, in the bar of a Shell: one step back and the title. When it is short is said here, and only here: on a
 *  phone, and in a frame without a navigation. `out`: not in the short trail. `only` and `copy`: in no other. */
const SHORT = {
  out: "max-sm:hidden [[data-8gn1-shell]:not(:has([data-8gn1-shell-nav]))_&]:hidden",
  only: "hidden max-sm:inline-block [[data-8gn1-shell]:not(:has([data-8gn1-shell-nav]))_&]:inline-block",
  copy: "hidden max-sm:flex [[data-8gn1-shell]:not(:has([data-8gn1-shell-nav]))_&]:flex",
  /** On a phone the step back begins beside the product or the menu button, and takes the rest of that row. The title goes on
   *  below it, and is written out. At a desk the trail starts from the leasts of its two names, and never gets less. */
  trail: "max-sm:grow max-sm:basis-24 [[data-8gn1-shell]:not(:has([data-8gn1-shell-nav]))_&]:grow sm:[[data-8gn1-shell]:not(:has([data-8gn1-shell-nav]))_&]:max-w-max sm:[[data-8gn1-shell]:not(:has([data-8gn1-shell-nav]))_&]:shrink-0 sm:[[data-8gn1-shell]:not(:has([data-8gn1-shell-nav]))_&]:basis-38",
  title: "max-sm:whitespace-normal max-sm:wrap-anywhere",
  /** Between the step back and the title, where no separator stands. */
  gap: "max-sm:pe-1.5 [[data-8gn1-shell]:not(:has([data-8gn1-shell-nav]))_&]:pe-1.5",
};

/** A name that leads somewhere. Of a part of the client's own we cannot know it, and take it that it does. */
const leads = (name: React.ReactNode) =>
  !React.isValidElement<BreadcrumbProps>(name) || name.type !== Breadcrumb || (!name.props.current && (!!name.props.asChild || name.props.href !== undefined));

/** The names one by one, also those a client has put together in a fragment. */
function namesIn(children: React.ReactNode, before = ""): { key: string; name: React.ReactNode }[] {
  return React.Children.toArray(children).flatMap((name, i) => {
    if (typeof name === "string" && !name.trim()) return [];
    const key = `${before}${React.isValidElement(name) ? name.key : i}`;
    if (React.isValidElement<{ children?: React.ReactNode }>(name) && name.type === React.Fragment) return namesIn(name.props.children, key);
    return [{ key, name }];
  });
}

const stroke = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const Separator = ({ className }: { className?: string | false }) => (
  <svg {...stroke} className={cn("mirrored size-3 shrink-0 text-muted", className)}>
    <path d="m9 5 7 7-7 7" />
  </svg>
);

/** It points back as the page is written. The link takes its direction from its own words, with `dir="auto"`, which the
 *  theme's number does not follow. So the page decides, also for a name that is written the other way. */
const BackArrow = () => (
  <svg {...stroke} data-8gn1-back="" className={cn("mirrored me-1 size-4 align-text-bottom", SHORT.only)}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

/** All words in the names, to notice that they are others. */
const wordsIn = (names: React.ReactNode): string =>
  React.Children.toArray(names)
    .map((name) => (React.isValidElement<{ children?: React.ReactNode }>(name) ? wordsIn(name.props.children) : name))
    .join(" ");

/** How many more names go behind the dots, because a name in the row has less room than its least.
 *  It settles: a number of names that had too little room is remembered with the width it needs, and does not come back in
 *  a narrower one. So the same width always shows the same names.
 *  `wish` goes on an element without height after the row. It is as wide as the row must be for one more name. In a box
 *  that is only as wide as what is in it, the row would never get wider again without it. */
function useRoom(most: number, words: string) {
  const row = React.useRef<HTMLOListElement>(null);
  const dots = React.useRef<HTMLLIElement>(null);
  const wish = React.useRef<HTMLDivElement>(null);
  const [gone, setGone] = React.useState(0);
  const needs = React.useRef<{ words: string; width: number[] }>({ words, width: [] });
  const asked = React.useRef<{ held: boolean } | null>(null);
  useClientLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const has = (place: HTMLElement | null) => !!place?.contains(document.activeElement);
    // The name with the focus has just gone behind the dots, or the dots with the focus have gone.
    if (asked.current?.held && !has(el)) (dots.current?.querySelector("button") ?? el.querySelector("a"))?.focus({ preventScroll: true });
    asked.current = null;
    if (needs.current.words !== words) needs.current = { words, width: [] };
    wish.current!.style.width = gone ? `${Math.ceil(needs.current.width[gone - 1] ?? 0)}px` : "";
    const ask = (next: number) => {
      if (next === gone) return;
      asked.current = { held: has(el) };
      setGone(next);
    };
    const look = () => {
      if (asked.current) return; // The row is about to change, and it looks again then.
      // A phone, or the short trail: nothing there goes behind the dots.
      if (getComputedStyle(el).flexWrap === "wrap" || el.querySelector("[data-8gn1-back]")?.getClientRects().length) return ask(0);
      const room = el.getBoundingClientRect().width;
      const { width } = needs.current;
      let short = 0;
      for (const place of el.children) {
        const name = place.querySelector("[data-8gn1-breadcrumb]");
        const least = parseFloat(getComputedStyle(place).flexBasis);
        if (name && least) short += Math.max(0, Math.min(least - place.getBoundingClientRect().width, name.scrollWidth - name.clientWidth));
      }
      if (short > 1) {
        width[gone] = room + short - 1;
        ask(Math.min(gone + 1, most));
        // The dots do not go away under the focus, which is also in the open panel. It looks again when the focus leaves.
      } else if (gone && !has(dots.current) && room >= (width[gone - 1] ?? 0)) ask(gone - 1);
    };
    const again = () => {
      needs.current.width = [];
      look();
    };
    // A moment later, because a panel that closes gives the focus back to the dots.
    let later: ReturnType<typeof setTimeout>;
    const leave = () => {
      clearTimeout(later);
      later = setTimeout(look);
    };
    look();
    el.addEventListener("focusout", leave);
    document.fonts?.addEventListener("loadingdone", again);
    const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(look) : null;
    sizes?.observe(el);
    // A name can get its words later, in a component of the client's own.
    for (const place of el.children) sizes?.observe(place);
    return () => {
      clearTimeout(later);
      el.removeEventListener("focusout", leave);
      document.fonts?.removeEventListener("loadingdone", again);
      sizes?.disconnect();
    };
  });
  return { row, dots, wish, gone: Math.min(gone, most) };
}

export interface BreadcrumbsProps extends React.HTMLAttributes<HTMLElement> {
  /** The names, from the top of the app to this page: one `Breadcrumb` each. */
  children?: React.ReactNode;
  /** The name of this navigation for a screen reader. */
  label?: string;
  /** The name of the button with three dots, and of the panel it opens. */
  moreLabel?: string;
}

export const Breadcrumbs = React.forwardRef<HTMLElement, BreadcrumbsProps>(({ className, children, label = "Breadcrumb", moreLabel = "More places", ...props }, ref) => {
  const inShellBar = React.useContext(InShellBar);
  const names = namesIn(children);
  const counted = names.length > MOST ? names.length - 3 : 0;
  const { row: rowRef, dots, wish, gone } = useRoom(Math.max(0, names.length - 1 - counted), wordsIn(children));
  if (!names.length) return null;
  // The first name stays longest, then the one before the last. The last one never goes.
  const leaving = [...names.slice(1, -1), names[0]].slice(0, counted + gone);
  const hidden = names.filter((name) => leaving.includes(name));
  const row = names.filter((name) => !leaving.includes(name));
  if (hidden.length) row.splice(row[0] === names[0] ? 1 : 0, 0, { key: "more", name: <More label={moreLabel} names={hidden} /> });
  const last = row.length - 1;
  // The step back: the nearest name before this page that leads somewhere, wherever it stands.
  const step = names.slice(0, -1).findLast(({ name }) => leads(name));
  const back = step ? row.indexOf(step) : -1;
  return (
    <nav ref={ref} aria-label={label} data-8gn1-breadcrumbs="" className={cn("min-w-0 text-body", inShellBar && SHORT.trail, className)} {...props}>
      <ol ref={rowRef} className="flex items-center gap-x-1.5 gap-y-2 max-sm:flex-wrap">
        {/* It is behind the dots, so the short trail has a copy of it. */}
        {inShellBar && step && back < 0 && (
          <li className={cn("min-h-6 min-w-0 items-center", PLACE, LEAST.link, SHORT.gap, SHORT.copy)}>
            <PlaceContext.Provider value={BACK}>{step.name}</PlaceContext.Provider>
          </li>
        )}
        {row.map(({ key, name }, i) => (
          // The dots cannot be cut: in a place that shrinks they would stand under the next separator.
          <li key={key} ref={key === "more" ? dots : undefined} className={cn("flex min-h-6 min-w-0 items-center gap-1.5", key === "more" ? "shrink-0" : [PLACE, i === last ? LEAST.last : i ? LEAST.link : LEAST.first], inShellBar && i !== last && (i === back ? SHORT.gap : SHORT.out))}>
            {i > 0 && <Separator className={inShellBar && SHORT.out} />}
            <PlaceContext.Provider value={!inShellBar ? ROW : i === last ? TITLE : i === back ? BACK : ROW}>{name}</PlaceContext.Provider>
          </li>
        ))}
      </ol>
      <div ref={wish} aria-hidden="true" className="max-w-full" />
    </nav>
  );
});
Breadcrumbs.displayName = "Breadcrumbs";

/** The three dots, and the panel with the names that are not in the row. The panel is the Popover's own. */
function More({ label, names }: { label: string; names: { key: string; name: React.ReactNode }[] }) {
  const [open, setOpen] = React.useState(false);
  const place = React.useMemo(() => ({ close: () => setOpen(false) }), []);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={label}
          // Enter that is still held down when it has pressed a name in the panel: the focus is back here by then, and it
          // would open the panel again.
          onKeyDown={(event) => {
            if (event.repeat && event.key === "Enter") event.preventDefault();
          }}
        >
          <svg {...stroke} strokeWidth={3}>
            <path d="M5 12h.01M12 12h.01M19 12h.01" />
          </svg>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={label} className="max-h-2/5 max-w-72 overflow-auto">
        <PlaceContext.Provider value={place}>
          <ol>
            {names.map(({ key, name }) => (
              <li key={key}>{name}</li>
            ))}
          </ol>
        </PlaceContext.Provider>
      </PopoverContent>
    </Popover>
  );
}

const LINK = "underline underline-offset-2 hover:decoration-2";
/** On a phone a link in the row is as tall as a finger needs. What is cut can hold no `touch-area`, so this is padding,
 *  and the margin takes the room back. */
const TALL = "max-sm:-my-2.5 max-sm:py-2.5";
/** On a phone the shell's top bar is at the top of the window, and a tall link there reaches above it. With the keyboard on
 *  it the box is as high as its words, and the margin keeps them where they are: so the ring has its room. */
const IN_THE_BAR = "max-sm:[[data-8gn1-shell-bar]_&]:focus-visible:-my-0.5 max-sm:[[data-8gn1-shell-bar]_&]:focus-visible:py-0.5";
const IN_PANEL = "block corner-sm px-2 py-1 wrap-anywhere max-sm:py-2.5";

export interface BreadcrumbProps extends React.AnchorHTMLAttributes<HTMLElement> {
  /** The address of the page. Without one the name is plain text: a section that is not a page. */
  href?: string;
  /** Put the name's look on the one element inside it, such as your framework's own link. */
  asChild?: boolean;
  /** This page: the last name. It is never a link. */
  current?: boolean;
}

export const Breadcrumb = React.forwardRef<HTMLElement, BreadcrumbProps>(({ className, href, asChild = false, current = false, children, onClick, ...props }, ref) => {
  const place = React.useContext(PlaceContext);
  if (!place) throw new Error("<Breadcrumb> must be inside <Breadcrumbs>.");
  const { close } = place;
  const isTitle = current && !!place.title;
  const isLink = !current && (asChild || href !== undefined);
  const all = {
    ...props,
    ref: ref as React.Ref<never>,
    "data-8gn1-breadcrumb": "",
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      onClick?.(event as React.MouseEvent<HTMLAnchorElement>);
      // Also when the client's own link has prevented the event: that is how a router goes to a page without loading it.
      if (isLink) close?.();
    },
    className: cn(
      isTitle ? ["text-title role-strong", SHORT.title] : current ? "role-default" : "role-subtle",
      isLink && LINK,
      close ? cn(IN_PANEL, isLink && "role-default hover:bg-hover focus-ring-inside") : cn("focus-ring", isLink && TALL, isLink && IN_THE_BAR, !current && "sm:max-w-60"),
      className,
    ),
  };
  const arrow = place.back ? <BackArrow /> : null;
  const name = current ? (
    <Current as={isTitle ? "h1" : "span"} {...all}>{wordsOf(children, asChild)}</Current>
  ) : asChild ? (
    <Slot {...all} {...(href !== undefined && { href })}>
      {arrow && React.isValidElement<{ children?: React.ReactNode }>(children) ? React.cloneElement(children, undefined, arrow, children.props.children) : children}
    </Slot>
  ) : isLink ? (
    <a href={href} {...all}>
      {arrow}
      {children}
    </a>
  ) : (
    <span {...all}>{children}</span>
  );
  return close ? name : <Cut focusable={!isLink}>{name}</Cut>;
});
Breadcrumb.displayName = "Breadcrumb";

/** THE LAST NAME IS DRAWN HERE, and only here: this page, as plain text, or as the page's heading in the bar of a Shell. */
const Current = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement> & { as: "h1" | "span" }>(({ as: Comp, ...props }, ref) => (
  <Comp ref={ref as React.Ref<never>} aria-current="page" {...props} />
));
Current.displayName = "Current";

/** This page is never a link. Of a client's own link only the words are taken. */
const wordsOf = (children: React.ReactNode, asChild: boolean) =>
  asChild && React.isValidElement<{ children?: React.ReactNode }>(children) ? children.props.children : children;

const isCut = (el: HTMLElement) => el.scrollWidth > el.clientWidth;

/** Cuts a name at its end when there is no room for it, and gives it its full words as a tooltip then, and only then.
 *  `dir="auto"`: the end is where the name's own writing ends, also for an English name on a page that is written right to
 *  left.
 *  `focusable`: a name that is no link can be reached by the keyboard while it is cut, or its words could not be. */
function Cut({ focusable, children }: { focusable: boolean; children: React.ReactNode }) {
  const el = React.useRef<HTMLElement>(null);
  const [open, setOpen] = React.useState(false);
  const [words, setWords] = React.useState("");
  const [stop, setStop] = React.useState(false);
  useClientLayoutEffect(() => {
    const name = el.current;
    if (!focusable || !name) return;
    // It stays a stop for the keyboard while the keyboard is on it, or the focus would be lost.
    const look = () => setStop(isCut(name) || name === name.ownerDocument.activeElement);
    look();
    name.addEventListener("blur", look);
    const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(look) : null;
    sizes?.observe(name);
    return () => {
      name.removeEventListener("blur", look);
      sizes?.disconnect();
    };
  }, [focusable, children]); // `children` is new each time, so this looks again when the words change.
  return (
    <Tooltip
      open={open}
      onOpenChange={(next) => {
        const name = el.current;
        if (next && !(name && isCut(name))) return;
        if (next) setWords(name!.textContent ?? "");
        setOpen(next);
      }}
    >
      <TooltipTrigger asChild ref={el as React.Ref<never>} dir="auto" className="min-w-0 truncate" {...(stop && { tabIndex: 0 })}>
        {children}
      </TooltipTrigger>
      <TooltipContent side="bottom" align="start" className="wrap-anywhere">
        {words}
      </TooltipContent>
    </Tooltip>
  );
}
