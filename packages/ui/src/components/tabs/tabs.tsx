"use client";

import * as React from "react";
import { cn } from "../../lib/cn";

/* Tabs stand on React alone. What a person gets:
   - A screen reader hears a tab list, each tab with its panel, and which one is selected.
   - Tab reaches the selected tab only; the arrow keys move between tabs, Home and End go to the
     first and the last, and a disabled tab is passed over. In a page written right to left, the
     left and right arrows swap, read from the page itself.
   - A tab is selected when it gets focus, or only on Enter, Space or a press with
     `activationMode="manual"`. */

interface TabsContextValue {
  baseId: string;
  value: string | undefined;
  select: (value: string) => void;
  orientation: "horizontal" | "vertical";
  manual: boolean;
}
const TabsContext = React.createContext<TabsContextValue | null>(null);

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
  /** `automatic`: a tab is selected when it gets focus. `manual`: only on Enter, Space or a press. */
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
        <div ref={ref} data-8gn1-tabs="" data-orientation={orientation} {...props} />
      </TabsContext.Provider>
    );
  },
);
Tabs.displayName = "Tabs";

export interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Whether the arrow keys go round from the last tab to the first, and back. */
  loop?: boolean;
}

const enabledTabs = (list: HTMLElement) => Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]')).filter((tab) => tab.closest('[role="tablist"]') === list && !(tab as HTMLButtonElement).disabled);

export const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(({ className, loop = true, onKeyDown, ...props }, ref) => {
  const { orientation } = useTabs("TabsList");
  return (
    <div
      ref={ref}
      role="tablist"
      data-8gn1-tabs-list=""
      aria-orientation={orientation}
      data-orientation={orientation}
      className={cn("flex gap-4 border-b border-border", className)}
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
  );
});
TabsList.displayName = "TabsList";

export interface TabsTriggerProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "value"> {
  /** Which tab this is. The `TabsContent` with the same value is its panel. */
  value: string;
}

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(({ className, value, disabled, onMouseDown, onKeyDown, onFocus, ...props }, ref) => {
  const tabs = useTabs("TabsTrigger");
  const selected = tabs.value === value;
  // Tab reaches one tab only: the selected one, or the first while none is selected.
  const own = React.useRef<HTMLButtonElement | null>(null);
  const [first, setFirst] = React.useState(false);
  React.useEffect(() => {
    if (tabs.value !== undefined) return setFirst(false);
    const list = own.current?.closest<HTMLElement>('[role="tablist"]');
    setFirst(!!list && enabledTabs(list)[0] === own.current);
  }, [tabs.value, disabled]);
  return (
    <button
      ref={(node) => {
        own.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      type="button"
      role="tab"
      data-8gn1-tabs-trigger=""
      id={idOf(tabs.baseId, "tab", value)}
      aria-selected={selected}
      aria-controls={idOf(tabs.baseId, "panel", value)}
      data-state={selected ? "active" : "inactive"}
      data-orientation={tabs.orientation}
      data-disabled={disabled ? "" : undefined}
      disabled={disabled}
      tabIndex={selected || first ? 0 : -1}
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
        if (event.defaultPrevented) return;
        // The main button only: a press with Control is a menu on a Mac.
        if (!disabled && event.button === 0 && !event.ctrlKey) tabs.select(value);
        else event.preventDefault();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented && !disabled && (event.key === " " || event.key === "Enter")) tabs.select(value);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        if (!event.defaultPrevented && !disabled && !tabs.manual) tabs.select(value);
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
      className={cn("pt-3.5 text-small role-subtle", className)}
      {...props}
    >
      {children}
    </div>
  );
});
TabsContent.displayName = "TabsContent";
