// The scenes of the iPhone pass (`?show=pass&scene=…`): what a finger should try on the pieces that were merged, and that no
// other page of the phone check asks. Each scene starts at the button "start", so that the touch with which the check learns
// where the page stands (near the right edge) closes nothing. The page decides nothing: it writes what it sees, and
// PhoneCheck.swift reads it. Several scenes are the test pages of the browser tests, drawn here as they are.
import * as React from "react";
import { BarChart, PieChart, Series } from "../../packages/plugin-chart/src";
import "../../packages/plugin-chart/src/styles.css";
import { Markdown, MarkdownEditor } from "../../packages/plugin-markdown/src/index";
import "../../packages/plugin-markdown/src/styles.css";
import { closed as boardHeader } from "../../packages/ui/src/blocks/screen-settings/screen-settings.example";
import { Breadcrumb, Breadcrumbs } from "../../packages/ui/src/components/breadcrumbs/breadcrumbs";
import { Button } from "../../packages/ui/src/components/button/button";
import { ConfirmDialog } from "../../packages/ui/src/components/confirm-dialog/confirm-dialog";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "../../packages/ui/src/components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSwitchItem, DropdownMenuTrigger } from "../../packages/ui/src/components/dropdown-menu/dropdown-menu";
import { Field } from "../../packages/ui/src/components/input/input";
import { Popover, PopoverContent, PopoverTrigger } from "../../packages/ui/src/components/popover/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../packages/ui/src/components/tabs/tabs";
import { Shell, ShellActions, ShellBar, ShellMain, ShellNav, ShellNavItem, ShellNavSection } from "../../packages/ui/src/components/shell/shell";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../packages/ui/src/components/table/table";
import { Toast, ToastAction, ToastClose, ToastProvider, ToastTitle, ToastViewport } from "../../packages/ui/src/components/toast/toast";
import { TooltipProvider } from "../../packages/ui/src/components/tooltip/tooltip";
import { signs, unitSide } from "../../packages/plugin-chart/test/drawn-signs";
import { draw as onePress } from "../../packages/ui/screenshots/one-press.page";
import { draw as scrollParts } from "../../packages/ui/screenshots/parts-that-scroll.page";
import { draw as unseen } from "../../packages/ui/screenshots/popover-unseen.page";
import { draw as touchBeside } from "../../packages/ui/screenshots/touch-beside.page";

const q = new URLSearchParams(location.search);
/** The names of entries that carry a second line: the check knows them by their first words. */
const LONG = ["Planning details", "Finished work", "Only my cards", "Person", "Project", "Choose columns", "Heading", "Bulleted list"];

const drawn = (e: Element) => {
  const r = e.getBoundingClientRect();
  if (!r.width || !r.height || getComputedStyle(e).visibility === "hidden") return false;
  // A popover that the browser has closed without a word still counts as open, and is not drawn.
  try {
    const top = e.closest("[popover]");
    return !top || top.matches(":popover-open");
  } catch {
    return true;
  }
};
const nameOf = (e: Element) => {
  const label = e.getAttribute("aria-label");
  if (label) return label;
  const by = e.getAttribute("aria-labelledby");
  return ((by && document.getElementById(by)?.textContent) || e.textContent || "").trim();
};
const box = document.documentElement.appendChild(document.createElement("div"));
box.style.display = "none";
const facts = new Map<string, HTMLElement>();
/** What the page sees, for the check. It stands outside the body, so that no scene reads its own words. */
function say(name: string, words: string) {
  let e = facts.get(name);
  if (!e) {
    e = box.appendChild(document.createElement("span"));
    e.dataset.said = name;
    facts.set(name, e);
  }
  if (e.textContent !== words) e.textContent = words;
}

/** Every control gets the name the check finds it by, and the page says what it sees: `steps` in the check's state. */
function watch() {
  const clicks: string[] = [];
  const named = (e: Element | null) => (e ? (e as HTMLElement).dataset?.b ?? nameOf(e).slice(0, 30) : "");
  window.addEventListener("click", (event) => {
    const e = (event.target as Element).closest("button, a, [role^=menuitem], [role=option], input, label");
    if (e) clicks.push(named(e));
  }, true);
  setInterval(() => {
    for (const e of document.querySelectorAll<HTMLElement>("button, a[href], input, textarea, [role^=menuitem], [role=option], [data-editor-tool]")) {
      const name = nameOf(e);
      e.dataset.b = LONG.find((start) => name.startsWith(start)) ?? name.slice(0, 30);
    }
    for (const e of document.querySelectorAll<HTMLElement>("[data-8gn1-scroll-stop]")) e.dataset.b = `stop ${nameOf(e).slice(0, 20)}`;
    const open = [...document.querySelectorAll("[role=dialog], [role=menu], [role=listbox], dialog[open]")].filter((e) => !(e.parentElement?.closest("dialog") && e.tagName === "DIALOG") && !e.hasAttribute("data-8gn1-shell-drawer") && drawn(e));
    const drawer = document.querySelector("[data-8gn1-shell-drawer][open]") ? ["the drawer"] : [];
    say("open", [...drawer, ...open.map((e) => (e.tagName === "DIALOG" || e.getAttribute("role") === "dialog" ? nameOf(e.querySelector("h2") ?? e) : `${e.getAttribute("role")} ${nameOf(e)}`).slice(0, 30))].join(", "));
    say("focus", document.activeElement === document.body ? "" : named(document.activeElement));
    say("clicks", clicks.join(", "));
    say("checked", [...document.querySelectorAll("[role^=menuitem][aria-checked=true]")].map(named).join(", "));
    const rows = [...document.querySelectorAll("[role^=menuitem]")].filter(drawn).map((e) => Math.round(e.getBoundingClientRect().height));
    say("rows", rows.length ? String(Math.min(...rows)) : "");
    const bodies = [...document.querySelectorAll<HTMLElement>("dialog *, [data-8gn1-scroll-stop]")].filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).filter((e) => /auto|scroll/.test(getComputedStyle(e).overflow));
    say("scrolled", bodies.map((e) => `${Math.round(e.scrollLeft)},${Math.round(e.scrollTop)}`).join(" "));
    // A ring is what a person would see around what they tapped.
    const at = document.activeElement;
    say("ring", at && at !== document.body && at.matches(":focus-visible") && !at.matches("input, textarea, [contenteditable=true]") ? named(at) : "");
  }, 100);
}

/** A place that nothing lies on, for a tap beside. It takes no touch itself. */
function empty(top: string, side: React.CSSProperties) {
  const e = document.documentElement.appendChild(document.createElement("div"));
  e.dataset.empty = "";
  Object.assign(e.style, { position: "fixed", top, width: "4px", height: "4px", pointerEvents: "none", ...side });
}

/** A popover with a field, and a press outside that opens a dialog; with `deep`, the field is in a popover in the popover. */
function Blur({ deep }: { deep?: boolean }) {
  const [asked, setAsked] = React.useState(false);
  // A field may ask for the dialog from its `onBlur` too. Safari does not always tell it of the blur, so a button asks as well.
  const field = <input aria-label="Field" className="w-full border" style={{ fontSize: 16 }} onBlur={() => setAsked(true)} />;
  return (
    <div className="p-4">
      <Popover>
        <PopoverTrigger asChild><Button variant="secondary">More</Button></PopoverTrigger>
        <PopoverContent aria-label="More" align="start" className="w-64 p-3">
          {deep ? (
            <Popover>
              <PopoverTrigger asChild><Button variant="secondary">Shade</Button></PopoverTrigger>
              <PopoverContent aria-label="Shades" align="start" className="w-48 p-2">{field}</PopoverContent>
            </Popover>
          ) : field}
        </PopoverContent>
      </Popover>
      {/* At the right edge, where no panel lies on it, and high enough to stay above the keyboard. */}
      <div className="mt-2 flex justify-end"><Button onClick={() => setAsked(true)}>Ask</Button></div>
      <Dialog open={asked} onOpenChange={setAsked}>
        <DialogContent aria-describedby={undefined}><DialogTitle>Keep it?</DialogTitle><DialogClose asChild><Button>Close it</Button></DialogClose></DialogContent>
      </Dialog>
    </div>
  );
}

/** A popover that is open when the drawer is asked for. */
function OverDrawer() {
  return (
    <TooltipProvider>
      <Shell>
        <ShellNav label="Main"><ShellNavItem href="#tides" onClick={(event) => event.preventDefault()}>Tides</ShellNavItem></ShellNav>
        <ShellBar>Harbour</ShellBar>
        <ShellMain>
          <div className="p-2">
            <Popover>
              <PopoverTrigger asChild><Button variant="secondary">Filters</Button></PopoverTrigger>
              <PopoverContent aria-label="Filters" align="start" className="w-56 p-3">Narrow the list</PopoverContent>
            </Popover>
          </div>
        </ShellMain>
      </Shell>
    </TooltipProvider>
  );
}

const gear = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden><circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="9" /></svg>;
/** The gear of the block, in the bar of an app's frame beside the main action. */
function Frame() {
  const [on, setOn] = React.useState(true);
  return (
    <TooltipProvider>
      <Shell>
        <ShellNav label="Main"><ShellNavItem href="#board" onClick={(event) => event.preventDefault()}>Board</ShellNavItem></ShellNav>
        <ShellBar>
          <Breadcrumbs><Breadcrumb current>Board</Breadcrumb></Breadcrumbs>
          <ShellActions>
            <Button variant="secondary">Export</Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button iconOnly variant="ghost" aria-label="Board settings">{gear}</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuSwitchItem checked={on} onCheckedChange={setOn}>Planning details</DropdownMenuSwitchItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button>New card</Button>
          </ShellActions>
        </ShellBar>
        <ShellMain><div className="p-4">The board</div></ShellMain>
      </Shell>
    </TooltipProvider>
  );
}

const months = [{ month: "يناير", net: -4 }, { month: "فبراير", net: 9 }, { month: "مارس", net: -7 }];
const cargo = [{ kind: "حبوب", tonnes: 100_000 }, { kind: "خشب", tonnes: 1 }, { kind: "Returns", tonnes: -4 }];
const unit = (value: number) => `${value} طن`;
/** A bar chart and a pie from right to left, with a unit in Arabic. */
function Charts() {
  React.useEffect(() => {
    const look = setInterval(() => {
      const tip = document.querySelector("[role=application] [dir].absolute");
      const all = signs().filter((one) => one.where !== "said");
      let side = "";
      try {
        side = tip ? unitSide() : "";
      } catch {
        /* no number in it */
      }
      say("tip", tip?.textContent ?? "");
      say("wrong", all.filter((one) => !one.before).map((one) => `${one.where}: ${one.words}`).join("; ").slice(0, 200));
      say("unit", side);
      say("seen", [...new Set(all.map((one) => one.where))].sort().join(" "));
    }, 200);
    return () => clearInterval(look);
  }, []);
  return (
    <div dir="rtl" className="p-4">
      <div data-b="Bars"><BarChart label="الصافي" data={months} x="month" showValues format={unit}><Series field="net" label="الصافي" /></BarChart></div>
      <div data-b="Pie"><PieChart label="الشحن" data={cargo} name="kind" value="tonnes" format={unit} /></div>
    </div>
  );
}

const TEXT = `A line before, with [a link](#here) in it.

\`\`\`
const theBerthPlanOfTheWeek = await harbour.plan({ week: 12, quays: ["north", "south"], tugs: 3 });
\`\`\`

| Task | Owner | Started | Due | Hours | Quay | Berth | Draught | Length | Tugs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Redraw](#redraw) | Robin | 3 March | 12 March | 6.0 | North | 14 | 4.2 | 14.5 | 3 |
`;
/** A wide code block and a wide table to swipe, and a wide table with a menu and a confirm dialog in it. */
function Wide() {
  const [asked, setAsked] = React.useState(false);
  return (
    <div className="grid gap-4 p-4 text-small" onClickCapture={(event) => (event.target as Element).closest("a") && event.preventDefault()}>
      <div style={{ width: 300 }}><Markdown codeLabel="The plan" tableLabel="The work">{TEXT}</Markdown></div>
      <div style={{ width: 300 }}>
        <Table aria-label="Berths">
          <TableHeader><TableRow>{["Berth", "Boat", "Arrives", "Leaves", "Length"].map((c) => <TableHead key={c} className="whitespace-nowrap">{c}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button size="sm" variant="secondary">Row</Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="start"><DropdownMenuItem onSelect={() => setAsked(true)}>Release</DropdownMenuItem></DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
              {["Sea Lark of the North", "3 March 2027", "12 March 2027", "14.5 metres"].map((c) => <TableCell key={c} className="whitespace-nowrap">{c}</TableCell>)}
            </TableRow>
          </TableBody>
        </Table>
      </div>
      <ConfirmDialog open={asked} onOpenChange={setAsked} title="Release it?" description="The berth is free after it." confirmLabel="Release it" cancelLabel="Keep" onConfirm={() => setAsked(false)} />
      <div style={{ height: 420 }} />
    </div>
  );
}

/** Three controls close together that are tapped in turn, and a toast with "Undo" beside its cross. `touchBeside` draws the rest. */
function Close() {
  const [sent, setSent] = React.useState(false);
  return (
    <ToastProvider duration={60_000}>
      <div className="flex items-center gap-1 px-4 py-2">
        <Button size="xs" iconOnly aria-label="minus">−</Button>
        <Button size="xs" iconOnly aria-label="plus">+</Button>
        <Button size="sm" className="ms-8" onClick={() => setSent(true)}>Send a toast</Button>
      </div>
      {/* Three buttons with no styles of ours, as small and as close: what Safari does of itself. */}
      <div style={{ display: "flex", gap: 4, padding: "24px 16px" }}>
        {["bare before", "bare off", "bare after"].map((name) => <button key={name} aria-label={name} disabled={name === "bare off"} style={{ width: 19, height: 19, padding: 0 }}>×</button>)}
      </div>
      {sent && (
        <Toast onOpenChange={() => setSent(false)}>
          <ToastTitle>Boat moved</ToastTitle>
          <ToastAction altText="Undo">Undo it</ToastAction>
          <ToastClose asChild><Button variant="ghost" size="sm" iconOnly aria-label="Dismiss it">×</Button></ToastClose>
        </Toast>
      )}
      <ToastViewport />
    </ToastProvider>
  );
}

/** A confirm dialog; with `big`, the text is more than twice as large, as a person's setting can make it. */
function Confirm() {
  const [asked, setAsked] = React.useState(false);
  React.useEffect(() => { if (q.has("big")) document.documentElement.style.fontSize = "220%"; }, []);
  return (
    <div className="p-4">
      <Button onClick={() => setAsked(true)}>Ask</Button>
      <ConfirmDialog open={asked} onOpenChange={setAsked} title="Delete the plan?" description="It cannot be brought back." confirmLabel="Delete it" cancelLabel="Cancel" onConfirm={() => setAsked(false)} />
    </div>
  );
}

/** A navigation at the top: a drawer on an upright phone, a row on one that is turned. */
function Turn() {
  const place = (name: string) => <ShellNavItem key={name} href={`#${name}`} onClick={(event) => event.preventDefault()}>{name}</ShellNavItem>;
  return (
    <TooltipProvider>
      <Shell nav="top">
        <ShellNav label="Main">
          <ShellNavSection label="Berths">{["North quay", "Fuel dock"].map(place)}</ShellNavSection>
          {["Tides", "Repairs"].map(place)}
        </ShellNav>
        <ShellBar>Harbour</ShellBar>
        <ShellMain><div className="p-4" style={{ height: 900 }}>The harbour</div></ShellMain>
      </Shell>
    </TooltipProvider>
  );
}

const VIEWS = ["Today", "Arrivals", "Departures", "Tide tables", "Repairs", "Files"];
/** A row of tabs with more labels than a phone holds: a finger swipes it (#616). */
function Views() {
  const [view, setView] = React.useState("Today");
  React.useEffect(() => say("view", view), [view]);
  React.useEffect(() => {
    const look = setInterval(() => {
      const row = document.querySelector<HTMLElement>("[data-8gn1-tabs-list]");
      if (!row) return;
      row.dataset.b = "row";
      say("row", String(Math.round(row.scrollLeft)));
    }, 100);
    return () => clearInterval(look);
  }, []);
  return (
    <div className="p-4">
      <Tabs value={view} onValueChange={setView}>
        <TabsList aria-label="Views">{VIEWS.map((name) => <TabsTrigger key={name} value={name}>{name}</TabsTrigger>)}</TabsList>
        {VIEWS.map((name) => <TabsContent key={name} value={name} className="p-2">{name}</TabsContent>)}
      </Tabs>
      <div style={{ height: 900 }} />
    </div>
  );
}

/** A message that goes when the text is tapped, as an app clears an error when a person begins to correct it (#719). */
function Message() {
  const [error, setError] = React.useState<string | undefined>("Too short.");
  const [value, setValue] = React.useState("one two three four five six");
  const [at, setAt] = React.useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const around = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => say("value", value), [value]);
  // Whether the message is drawn, and not only what the app asked for. And where the word "three" is, so that the check can touch it.
  React.useEffect(() => {
    const look = setInterval(() => {
      say("message", around.current?.textContent?.includes("Too short.") ? "there" : "gone");
      const words = around.current?.querySelector(".ProseMirror");
      if (!words) return;
      const all = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
      for (let node = all.nextNode() as Text | null; node; node = all.nextNode() as Text | null) {
        const from = node.data.indexOf("three");
        if (from < 0) continue;
        const range = document.createRange();
        range.setStart(node, from);
        range.setEnd(node, from + "three".length);
        const r = range.getBoundingClientRect(), place = { left: r.x + scrollX, top: r.y + scrollY, width: r.width, height: r.height };
        setAt((was) => (JSON.stringify(was) === JSON.stringify(place) ? was : place));
        return;
      }
    }, 100);
    return () => clearInterval(look);
  }, []);
  return (
    <div className="p-4">
      <div ref={around} onClick={() => setError(undefined)}>
        <Field htmlFor="words" label="Words" error={error}>
          <MarkdownEditor id="words" aria-label="Words" value={value} onChange={setValue} rows={3} />
        </Field>
      </div>
      {at && <div aria-hidden data-b="word" style={{ position: "absolute", pointerEvents: "none", ...at }} />}
      <div style={{ height: 420 }} />
    </div>
  );
}

const SCENES: Record<string, () => React.ReactNode> = {
  views: () => <Views />,
  message: () => <Message />,
  settings: () => (empty("55%", { left: "30px" }), <div>{boardHeader()}<div style={{ height: 1200 }} /></div>),
  frame: () => <Frame />,
  blur: () => <Blur />,
  pair: () => <Blur deep />,
  "with-dialog": () => (unseen({ start: "by its button" }), null),
  "over-drawer": () => <OverDrawer />,
  press: () => {
    const around = (q.get("around") ?? undefined) as "dialog" | "drawer" | undefined;
    if (around === "drawer") empty("90px", { left: "80px" });
    else empty("300px", { right: "2px" });
    onePress({ inside: q.get("inside") as "menu", around, strict: false });
    return null;
  },
  charts: () => <Charts />,
  "scroll-dialog": () => (scrollParts({ dialog: { lines: 20 } }), null),
  wide: () => (empty("85%", { left: "30px" }), <Wide />),
  close: () => (touchBeside(), <Close />),
  confirm: () => <Confirm />,
  turn: () => (empty("70%", { right: "30px" }), <Turn />),
};

export function Pass({ scene }: { scene: string }) {
  const [started, setStarted] = React.useState<React.ReactNode | undefined>(undefined);
  const once = React.useRef(false);
  // Scenes that draw by themselves add to the body. So a scene is called once, from the press, and never while React draws.
  const start = () => {
    if (once.current) return;
    once.current = true;
    watch();
    setStarted(SCENES[scene]!() ?? null);
  };
  if (started !== undefined) return <>{started}</>;
  return <div className="p-4"><Button data-b="start" onClick={start}>start</Button></div>;
}
