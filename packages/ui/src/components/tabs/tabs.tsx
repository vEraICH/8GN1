"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { useSizes } from "./use-sizes";

/* Tabs stand on React alone. What a person gets:
   - A screen reader hears a tab list, each tab with its panel, and which one is selected.
   - Tab reaches one tab: the selected one, or the first that can be used when the selected one cannot.
     The arrow keys move between tabs, Home and End go to the first and the last, and a disabled tab is
     passed over. In a page written right to left, the left and right arrows swap, read from the page
     itself.
   - A tab is selected when the keys move to it, or by a press: Enter, Space, a click or a touch. The
     Tab key selects nothing. With `activationMode="manual"` only a press selects. */

interface TabsContextValue {
  baseId: string;
  value: string | undefined;
  select: (value: string) => void;
  orientation: "horizontal" | "vertical";
  manual: boolean;
}
const TabsContext = React.createContext<TabsContextValue | null>(null);
/** The value of the tab that the Tab key reaches, once the row has looked; `null` when none can be used. Before that: the selected tab. */
const StopContext = React.createContext<string | null | undefined>(undefined);

function useTabs(part: string): TabsContextValue {
  const context = React.useContext(TabsContext);
  if (!context) throw new Error(`<${part}> must be inside <Tabs>.`);
  return context;
}

/** A value may hold spaces or signs; an id may not. */
const idOf = (baseId: string, kind: "tab" | "panel", value: string) => `${baseId}-${kind}-${value.replace(/[^\w-]/g, (c) => `_${c.charCodeAt(0)}`)}`;

export interface TabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  /** The selected tab, when you keep the state yourself. Use it with `onValueChange`. */
  value?: string;
  /** The tab selected at first, when `Tabs` keeps the state. */
  defaultValue?: string;
  /** Called with a tab's value when a person selects it. */
  onValueChange?: (value: string) => void;
  /** Which way the tabs run. It decides which arrow keys move between them. */
  orientation?: "horizontal" | "vertical";
  /** `automatic`: a tab is selected when the arrow keys, Home or End move to it, and by a press. `manual`: only by a press: Enter, Space, a click or a touch. */
  activationMode?: "automatic" | "manual";
}

export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(
  ({ value: controlled, defaultValue, onValueChange, orientation = "horizontal", activationMode = "automatic", ...props }, ref) => {
    const [own, setOwn] = React.useState(defaultValue);
    const value = controlled !== undefined ? controlled : own;
    const baseId = React.useId();
    const select = React.useCallback(
      (next: string) => {
        if (next === value) return;
        if (controlled === undefined) setOwn(next);
        onValueChange?.(next);
      },
      [controlled, onValueChange, value],
    );
    const context = React.useMemo(() => ({ baseId, value, select, orientation, manual: activationMode === "manual" }), [baseId, value, select, orientation, activationMode]);
    return (
      <TabsContext.Provider value={context}>
        {/* As narrow as what it stands in, in a grid or a flexible row too: else the row of tabs widens the page. */}
        <div ref={ref} data-8gn1-tabs="" data-orientation={orientation} {...props} className={cn("min-w-0", props.className)} />
      </TabsContext.Provider>
    );
  },
);
Tabs.displayName = "Tabs";

export interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Whether the arrow keys go round from the last tab to the first, and back. */
  loop?: boolean;
}

const tabsIn = (list: HTMLElement) => Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]')).filter((tab) => tab.closest('[role="tablist"]') === list);
// Asked with `:disabled`, so that a tab inside a `<fieldset disabled>` counts as one that cannot be used.
const enabledTabs = (list: HTMLElement) => tabsIn(list).filter((tab) => !tab.matches(":disabled"));

/** Moves the row, and only the row, until the tab is in sight. `scrollIntoView` would move the page too. */
function reveal(row: HTMLElement, tab: Element) {
  const frame = row.getBoundingClientRect();
  const box = tab.getBoundingClientRect();
  // A dialog that is still growing into place is drawn smaller than it is.
  const scale = frame.width / row.offsetWidth || 1;
  const left = (box.left - frame.left) / scale;
  const right = (box.right - frame.right) / scale;
  // A tab wider than the row shows where its words begin: at the right, in a page written right to left.
  const by = getComputedStyle(row).direction === "rtl" ? Math.max(Math.min(left, 0), right) : Math.min(Math.max(right, 0), left);
  if (by) row.scrollLeft += by > 0 ? Math.ceil(by) : Math.floor(by);
}

/** Whether what lies in the row is wider than the row. Asked of the parts and not of `scrollWidth`, which also counts
 *  the area to press that reaches out of a tab on a phone. */
function tooWide(row: HTMLElement) {
  const parts = (Array.from(row.children) as HTMLElement[]).filter((part) => part.offsetWidth);
  const wide = Math.max(0, ...parts.map((part) => part.offsetLeft + part.offsetWidth)) - Math.min(...parts.map((part) => part.offsetLeft));
  const { paddingLeft, paddingRight } = getComputedStyle(row);
  return parts.length > 0 && wide > row.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) + 1;
}

/** What can change a row from outside: its width, and its words and how large they are drawn. Compared only between two
 *  looks at a row that scrolls, so that what scrolling itself changes does not count. */
const looks = (row: HTMLElement) => JSON.stringify([row.clientWidth, row.textContent, ...Array.from(row.children, (part) => (part as HTMLElement).offsetWidth)]);

/** Whether the row must scroll. A client's style can make a row fit only while it scrolls, and the answer would turn, and
 *  turn back, until React took the page away (#689). So a row that has started to scroll stops only when it fits and no
 *  longer looks as it did at the first look after it started: `kept`. A tab may also take its size by a transition, one of
 *  the client's own or the one of 0.01 ms that the theme gives with less movement. So before the answer changes, and
 *  before the row's look is kept, every transition in the row is brought to its end. */
function mustScroll(row: HTMLElement, kept: React.MutableRefObject<string | null>) {
  const does = row.hasAttribute("data-scrolls");
  if (!does) kept.current = null;
  let wide = tooWide(row);
  if (wide !== does || (does && kept.current === null)) {
    // A test's page has no movements to ask for. What moves without end cannot be finished, and is no transition.
    for (const moving of row.getAnimations?.({ subtree: true }) ?? []) if ("transitionProperty" in moving) moving.finish();
    wide = tooWide(row);
  }
  if (!does) return wide;
  kept.current ??= looks(row);
  return wide || looks(row) === kept.current;
}

/** The row of tabs, looked at after each render, when the page changes it and when a size in it changes: which tab the
 *  Tab key reaches, whether the row scrolls, and whether the selected tab is to be brought into sight. */
function useRow(list: React.RefObject<HTMLDivElement | null>, across: boolean) {
  const [stop, setStop] = React.useState<string | null>();
  // No class can tell a row that fits from one that does not, and a box that scrolls cuts what reaches out of it: the
  // ring, the area to press and the pixel by which a tab stands over the line. So the row scrolls only when it must.
  const [scrolls, setScrolls] = React.useState(false);
  // What was last brought into sight, and where the row lay then. While it stands, a row that a person has swiped since
  // stays where it is, also when a count in a label changes.
  const shown = React.useRef("");
  const left = React.useRef(0);
  const kept = React.useRef<string | null>(null);
  const look = React.useCallback(() => {
    const row = list.current;
    if (!row) return;
    const tabs = tabsIn(row);
    const chosen = tabs.find((tab) => tab.getAttribute("aria-selected") === "true");
    const usable = enabledTabs(row);
    setStop((chosen && usable.includes(chosen) ? chosen : usable[0])?.getAttribute("data-8gn1-tabs-value") ?? null);
    // A row that is not shown, in a closed panel, has no size: it is looked at again when it has one.
    if (!row.clientWidth) {
      shown.current = "";
      return;
    }
    setScrolls(across && mustScroll(row, kept));
    const now = chosen && row.hasAttribute("data-scrolls") ? `${chosen.id} ${row.clientWidth}` : "";
    // Fewer or narrower words can leave the row less far to go: the browser moves it back then, and not a person.
    const stays = Math.abs(Math.abs(row.scrollLeft) - Math.min(left.current, row.scrollWidth - row.clientWidth)) < 1;
    if (chosen && now && (now !== shown.current || stays)) {
      reveal(row, chosen);
      left.current = Math.abs(row.scrollLeft);
    }
    shown.current = now;
  }, [list, across]);
  useSizes(list, look);
  React.useEffect(() => {
    const row = list.current;
    if (!row) return;
    // A tab can be disabled, added or removed without the row being drawn again, and so can a `<fieldset>` around it.
    const changes = new MutationObserver(look);
    changes.observe(row, { subtree: true, childList: true, attributeFilter: ["disabled"] });
    for (let set = row.closest("fieldset"); set; set = set.parentElement?.closest("fieldset") ?? null) changes.observe(set, { attributeFilter: ["disabled"] });
    return () => changes.disconnect();
  }, [list, look]);
  return { stop, scrolls };
}

export const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(({ className, loop = true, onKeyDown, ...props }, ref) => {
  const { orientation } = useTabs("TabsList");
  const own = React.useRef<HTMLDivElement | null>(null);
  const { stop, scrolls } = useRow(own, orientation === "horizontal");
  return (
    <StopContext.Provider value={stop}>
      <div
        ref={(node) => {
          own.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        role="tablist"
        data-8gn1-tabs-list=""
        aria-orientation={orientation}
        data-orientation={orientation}
        data-scrolls={scrolls ? "" : undefined}
        // Its role says how the keys work, so the row is no stop of the Tab key. A browser can make one of a box that
        // scrolls and has nothing in it to stop at, as when every tab is disabled.
        tabIndex={scrolls ? -1 : undefined}
        className={cn(
          "flex gap-4 border-b border-border",
          // Only a row can scroll: one that runs downwards would lie under its panel.
          orientation === "horizontal" && "min-w-0",
          // The line is drawn inside the box that scrolls, where a tab can stand on it: a tab that stood over the
          // box's edge would be cut, and the row would scroll up and down by that pixel. It looks the same.
          scrolls && "flex-nowrap! grid-flow-col! auto-cols-max! grid-cols-none! grid-rows-none! overflow-x-auto justify-start! border-b-0 shadow-[inset_0_-1px_0_var(--border)] forced-colors:border-b [&_[role=tab]]:mb-0",
          // Nothing reaches out of a tab there: its ring lies inside it, and on a phone the tab is itself as large as the
          // area to press. No tab gives way: each is as wide as its words on one line, so that none is squeezed.
          // A row that scrolls is a row, also where the client's style makes a grid of it or stretches its tabs: else
          // words would lie over each other. A grid is made one row and stays a grid: a `display` of ours that wins
          // over the client's would also keep a row in sight that the client hides, on a phone or in print.
          scrolls && "[&_[role=tab]]:shrink-0! [&_[role=tab]]:basis-auto! [&_[role=tab]]:focus-ring-inside max-sm:[&_[role=tab]]:min-h-[44px] max-sm:[&_[role=tab]]:min-w-[44px]",
          className,
        )}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          const list = event.currentTarget;
          const tabs = enabledTabs(list);
          const at = tabs.indexOf(document.activeElement as HTMLElement);
          if (at < 0) return;
          // The page says which way it is written: by its style, or by a `dir` attribute above the list.
          const rtl = getComputedStyle(list).direction === "rtl" || list.closest("[dir]")?.getAttribute("dir") === "rtl";
          const [back, forward] = orientation === "vertical" ? ["ArrowUp", "ArrowDown"] : rtl ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
          let to: number;
          if (event.key === forward) to = at + 1;
          else if (event.key === back) to = at - 1;
          else if (event.key === "Home") to = 0;
          else if (event.key === "End") to = tabs.length - 1;
          else return;
          event.preventDefault();
          if (loop) to = (to + tabs.length) % tabs.length;
          tabs[Math.min(Math.max(to, 0), tabs.length - 1)]?.focus();
        }}
        {...props}
      />
    </StopContext.Provider>
  );
});
TabsList.displayName = "TabsList";

export interface TabsTriggerProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "value"> {
  /** Which tab this is. The `TabsContent` with the same value is its panel. */
  value: string;
}

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(({ className, value, disabled, onMouseDown, onKeyDown, onFocus, onClick, onBlur, ...props }, ref) => {
  const tabs = useTabs("TabsTrigger");
  const selected = tabs.value === value;
  const stop = React.useContext(StopContext);
  // Set while a press of the mouse or a key has asked already, or was refused, so that the focus and the click that
  // follow it do not ask again.
  const pressed = React.useRef<"asked" | "refused" | null>(null);
  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      data-8gn1-tabs-trigger=""
      data-8gn1-tabs-value={value}
      id={idOf(tabs.baseId, "tab", value)}
      aria-selected={selected}
      aria-controls={idOf(tabs.baseId, "panel", value)}
      data-state={selected ? "active" : "inactive"}
      data-orientation={tabs.orientation}
      data-disabled={disabled ? "" : undefined}
      disabled={disabled}
      tabIndex={(stop === undefined ? selected : stop === value) ? 0 : -1}
      className={cn(
        "-mb-px border-b-2 border-transparent px-1 py-2 text-small font-medium text-muted hover:text-foreground touch-area " +
          "data-[state=active]:border-primary data-[state=active]:text-foreground " +
          // A disabled tab looks as a disabled segment of SegmentedControl does. Forced colours say it by a colour.
          "disabled:cursor-not-allowed disabled:text-muted disabled:opacity-60 data-[state=active]:disabled:text-muted disabled:forced-off " +
          // Forced colours make a see-through line solid: the tabs that are not selected say there that theirs is only
          // room. In the colour of the page it would cut the line under the list, so there every tab stands on that line
          // and not over it: every one, so that nothing moves when another is selected.
          "focus-ring forced-colors:mb-0",
        selected ? "forced-chosen" : "forced-no-edge",
        className,
      )}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        if (event.button === 0) {
          pressed.current = "refused";
          // The press is over when this button is let go, wherever that is, also where no click follows. Its click comes
          // first. Not when the pointer leaves: it may come back, and another button may be pressed meanwhile.
          const page = event.currentTarget.ownerDocument;
          const over = (up: MouseEvent) => {
            if (up.button !== 0) return;
            page.removeEventListener("mouseup", over, true);
            setTimeout(() => (pressed.current = null));
          };
          page.addEventListener("mouseup", over, true);
        }
        if (event.defaultPrevented) return;
        // The main button only: a press with Control is a menu on a Mac.
        if (!disabled && event.button === 0 && !event.ctrlKey) {
          pressed.current = "asked";
          tabs.select(value);
        } else event.preventDefault();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented && !disabled && (event.key === " " || event.key === "Enter")) {
          pressed.current = "asked";
          tabs.select(value);
        }
      }}
      onClick={(event) => {
        onClick?.(event);
        // A screen reader can press a tab with a click and nothing before it.
        if (!event.defaultPrevented && !disabled && !pressed.current) tabs.select(value);
        pressed.current = null;
      }}
      onBlur={(event) => {
        onBlur?.(event);
        pressed.current = null;
      }}
      onFocus={(event) => {
        onFocus?.(event);
        // Only focus that comes from another tab of the row selects: the arrow keys bring it so. The Tab key, the app's
        // own `focus()` and anything else from outside selects nothing. A press has asked by itself, above.
        const from = event.relatedTarget as Element | null;
        const moved = from?.getAttribute("role") === "tab" && from.closest('[role="tablist"]') === event.currentTarget.closest('[role="tablist"]');
        if (!event.defaultPrevented && !disabled && !tabs.manual && moved && pressed.current !== "asked") tabs.select(value);
      }}
      {...props}
    />
  );
});
TabsTrigger.displayName = "TabsTrigger";

export interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Which tab's panel this is. */
  value: string;
  /** Keep the panel in the page while its tab is not selected. It is hidden then, and keeps its state. */
  forceMount?: boolean;
}

export const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(({ className, value, forceMount = false, children, ...props }, ref) => {
  const tabs = useTabs("TabsContent");
  const selected = tabs.value === value;
  if (!selected && !forceMount) return null;
  return (
    <div
      ref={ref}
      role="tabpanel"
      data-8gn1-tabs-content=""
      id={idOf(tabs.baseId, "panel", value)}
      aria-labelledby={idOf(tabs.baseId, "tab", value)}
      data-state={selected ? "active" : "inactive"}
      data-orientation={tabs.orientation}
      hidden={!selected}
      tabIndex={0}
      className={cn("pt-3.5 text-small role-subtle focus-ring", className)}
      {...props}
    >
      {children}
    </div>
  );
});
TabsContent.displayName = "TabsContent";
