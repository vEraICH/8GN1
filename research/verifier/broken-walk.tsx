// Pages that try the walk (drawn/steps.mjs): each holds one thing a walk can get wrong. The lines above a page say what
// the walk must give for it, through each camera that is named:
//   // desk: <the name of a frame>   in the order the frames come; a scrolled frame ends with where everything stands, and
//                                    another ends with `@x,y` when the page is scrolled there
//   // desk! <what> · <frame>        a line about a step, in the run's last lines
// A camera that is not named above a page is not compared. `drawn/draw.mjs` runs them with our samples. What holds for every
// frame of every page, such as its window and what it comes `from`, is in `drawn/marks.mjs`.
import * as React from "react";
import { Density } from "@8gn1/ui";

function Page({ children }: { children: React.ReactNode }) {
  return (
    <div data-sample-ready style={{ padding: 16, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8 }}>
      {children}
    </div>
  );
}
function useEscape(close: () => void) {
  React.useEffect(() => {
    const on = (event: KeyboardEvent) => event.key === "Escape" && close();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });
}

// desk: rest
// desk! opened nothing · open "Menu"
export const OpensNothing = () => (
  <Page>
    <button aria-haspopup="menu" aria-expanded="false">Menu</button>
  </Page>
);

// desk: rest
// desk! opened nothing · open "Flash"
export function ClosesByItself() {
  const [open, set] = React.useState(false);
  React.useEffect(() => {
    if (!open) return;
    const later = setTimeout(() => set(false), 300);
    return () => clearTimeout(later);
  }, [open]);
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={open} onClick={() => set(true)}>Flash</button>
      {open && <p>Gone in a moment</p>}
    </Page>
  );
}

// desk: rest
// desk: open "Facts"
// desk: closed again "Facts"
export function Pointed() {
  const [open, set] = React.useState(false);
  const [pressed, press] = React.useState(false);
  const later = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  useEscape(() => set(false));
  return (
    <Page>
      {/* A press takes the facts away for good, so a walk that presses where it should point finds nothing. */}
      <span data-sample-trigger="hover" onPointerEnter={() => (later.current = setTimeout(() => set(true), 700))} onClick={() => press(true)}>Facts</span>
      {open && !pressed && <div role="tooltip">Built in 2026</div>}
    </Page>
  );
}

// desk: rest
// desk: scrolled rest: "Inner", step 1 [Inner=100 Outer=0 the page=0]
// desk: scrolled rest: "Inner", step 2 [Inner=150 Outer=0 the page=0]
// desk: scrolled rest: "Outer", step 1 [Inner=150 Outer=200 the page=0]
// desk: scrolled rest: "Outer", step 2 [Inner=150 Outer=400 the page=0]
// desk: scrolled rest: the page, step 1 [Inner=150 Outer=400 the page=800]
// desk: scrolled rest: the page, step 2 [Inner=150 Outer=400 the page=1600]
// desk: scrolled rest: the page, step 3 [Inner=150 Outer=400 the page=2400]
// desk: open "Below"
// desk: closed again "Below"
// desk: scrolled open "Below": "Inner", step 1 [Inner=100 Outer=0 the page=0]
// desk: scrolled open "Below": "Inner", step 2 [Inner=150 Outer=0 the page=0]
// desk: scrolled open "Below": "Outer", step 1 [Inner=150 Outer=200 the page=0]
// desk: scrolled open "Below": "Outer", step 2 [Inner=150 Outer=400 the page=0]
// desk: scrolled open "Below": the page, step 1 [Inner=150 Outer=400 the page=800]
// desk: scrolled open "Below": the page, step 2 [Inner=150 Outer=400 the page=1600]
// desk: scrolled open "Below": the page, step 3 [Inner=150 Outer=400 the page=2400]
export function ScrollsInside() {
  const [open, set] = React.useState(false);
  useEscape(() => set(false));
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={open} onClick={() => set(true)}>Below</button>
      {open && <p>Shown</p>}
      <div aria-label="Outer" style={{ height: 200, overflow: "auto", width: 300, flex: "none" }}>
        <div style={{ height: 500 }}>
          <div aria-label="Inner" style={{ height: 100, overflow: "auto" }}>
            <div style={{ height: 250 }}>Rows</div>
          </div>
        </div>
        <div style={{ height: 100 }}>End</div>
      </div>
      <div style={{ height: 4000, flex: "none" }}>Long</div>
    </Page>
  );
}

// desk: rest
// desk! not at rest · rest
export function NeverAtRestByTime() {
  const [n, set] = React.useState(0);
  React.useEffect(() => {
    const beat = setInterval(() => set((v) => v + 1), 70);
    return () => clearInterval(beat);
  }, []);
  return (
    <Page>
      <div style={{ height: 20, width: 100 + (n % 7) * 10, background: "gray" }} />
    </Page>
  );
}

// The walk asks for reduced motion, and the theme then stops what moves: this page is at rest.
// desk: rest
export const StillWhenMotionIsReduced = () => (
  <Page>
    <style>{"@keyframes walk-grow { from { width: 50px } to { width: 300px } }"}</style>
    <div style={{ height: 20, background: "gray", animation: "walk-grow 3s linear infinite" }} />
  </Page>
);

// desk: rest
// desk: open "Panel"
// desk: closed again "Panel"
// desk: deeper "Panel" > "More"
// desk: closed again "Panel" > "More"
// desk! opened nothing · deeper "Panel" > "Dead"
// low: rest
// low: open "Panel"
export function OpensInside() {
  const [depth, set] = React.useState(0);
  const [third, more] = React.useState(false);
  useEscape(() => {
    set((d) => Math.max(0, d - 1));
    more(false);
  });
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={depth > 0} onClick={() => set(1)}>Panel</button>
      {depth > 0 && (
        <div role="dialog" aria-label="Panel">
          <button aria-haspopup="dialog" aria-expanded={depth > 1} onClick={() => set(2)}>More</button>
          <button aria-haspopup="menu" aria-expanded="false">Dead</button>
          {depth > 1 && (
            <div>
              {/* Two steps and no further: this one is not walked. */}
              <button aria-haspopup="dialog" aria-expanded={third} onClick={() => more(true)}>Third</button>
              {third && <p>Too deep</p>}
            </div>
          )}
        </div>
      )}
    </Page>
  );
}

// Escape is how a popover is closed. What it leaves open is said, and the frame is not called closed again.
// desk: rest
// desk: open "Details"
// desk: still open "Details"
// desk: open "Other"
// desk: closed again "Other"
// desk! still open · still open "Details"
export function EscapeDoesNotClose() {
  const [details, set] = React.useState(false);
  const [other, show] = React.useState(false);
  useEscape(() => show(false));
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={details} onClick={() => set(!details)}>Details</button>
      {details && <p>Stays</p>}
      <button aria-haspopup="dialog" aria-expanded={other} onClick={() => show(true)}>Other</button>
      {other && <p>Goes</p>}
    </Page>
  );
}

// desk: rest
// desk: open "Search"
// desk: still open "Search"
// desk! still open · still open "Search"
export function TakesTheFocus() {
  const [open, set] = React.useState(false);
  const away = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (open) away.current?.focus();
  }, [open]);
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={open} onClick={() => set(true)}>Search</button>
      {/* It listens for Escape only while the focus is inside it, and the focus has gone elsewhere. */}
      {open && <div onKeyDown={(e) => e.key === "Escape" && set(false)}><button>Inside</button></div>}
      <input ref={away} aria-label="Elsewhere" />
    </Page>
  );
}

// desk: rest
// desk: open "Add"
// desk: closed again "Add"
// desk: open "Add" #2
// desk: closed again "Add" #2
// desk: open "Add" #3
// desk: closed again "Add" #3
// phone: rest
// phone: open "Add" #2
// phone: closed again "Add" #2
// phone: open "Add" #3
// phone: closed again "Add" #3
export function SameName() {
  const [which, set] = React.useState(0);
  useEscape(() => set(0));
  return (
    <Page>
      <style>{"@media (width < 40rem) { .walk-wide-only { display: none } }"}</style>
      {[1, 2, 3].map((n) => (
        <button key={n} className={n === 1 ? "walk-wide-only" : undefined} aria-haspopup="dialog" aria-expanded={which === n} onClick={() => set(n)}>Add</button>
      ))}
      {which > 0 && <p>Number {which}</p>}
    </Page>
  );
}

// desk: rest
// desk! disabled, not pressed · open "Locked"
export const AlreadyOpenAndDisabled = () => (
  <Page>
    <button aria-expanded="true">Shown</button>
    <p>Open from the start</p>
    <button aria-expanded="false" disabled>Locked</button>
  </Page>
);

// desk: rest
// desk! could not press · open "Under" (something lies on it)
export const Covered = () => (
  <Page>
    <div style={{ position: "relative" }}>
      <button aria-expanded="false">Under</button>
      <div style={{ position: "absolute", inset: 0 }} />
    </div>
  </Page>
);

// desk: rest
// desk: scrolled rest: the page, step 1 [the page=800]
// desk: scrolled rest: the page, step 2 [the page=1600]
// desk: scrolled rest: the page, step 3 [the page=2400]
// desk: open "Window"
// desk: closed again "Window"
// desk: scrolled open "Window": "Notes", step 1 [Notes=80]
// desk: scrolled open "Window": "Notes", step 2 [Notes=160]
// desk: scrolled open "Window": "Notes", step 3 [Notes=240]
export function LocksThePage() {
  const [open, set] = React.useState(false);
  useEscape(() => set(false));
  return (
    <Page>
      {open && <style>{"html { overflow: hidden }"}</style>}
      <button aria-haspopup="dialog" aria-expanded={open} onClick={() => set(true)}>Window</button>
      {open && (
        <div role="dialog" aria-label="Window" style={{ position: "fixed", top: 60, left: 16, background: "white", border: "1px solid" }}>
          <div aria-label="Notes" style={{ height: 80, width: 200, overflow: "auto" }}>
            <div style={{ height: 400 }}>Notes</div>
          </div>
        </div>
      )}
      <div style={{ height: 4000, flex: "none" }}>Long</div>
    </Page>
  );
}

// What is added to the page and cannot be seen is nothing to a person.
// desk: rest
// desk! opened nothing · open "Ghost"
export function OpensOnlyWhatIsHidden() {
  const [open, set] = React.useState(false);
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={open} onClick={() => set(true)}>Ghost</button>
      {open && <p hidden>Nobody sees this</p>}
    </Page>
  );
}

// A panel that stays in the page, hidden, after it has closed: the page looks as before.
// desk: rest
// desk: open "Kept"
// desk: closed again "Kept"
export function KeptAfterClosing() {
  const [open, set] = React.useState<boolean>();
  useEscape(() => set((was) => was && false));
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={!!open} onClick={() => set(true)}>Kept</button>
      {open !== undefined && <p style={{ display: open ? undefined : "none" }}>Still here</p>}
    </Page>
  );
}

// The page moves a part when it opens and leaves it there: the walk must not put it back.
// desk: rest
// desk: open "Jump"
// desk: closed again "Jump"
// desk! looks otherwise after Escape · closed again "Jump"
export function MovesAPartItself() {
  const [open, set] = React.useState(false);
  const part = React.useRef<HTMLDivElement>(null);
  useEscape(() => set(false));
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={open} onClick={() => (set(true), part.current!.scrollTo({ top: 50 }))}>Jump</button>
      {open && <p>Shown</p>}
      <div ref={part} style={{ height: 40, overflow: "hidden" }}>
        <p style={{ height: 40 }}>First</p>
        <p style={{ height: 80 }}>Second</p>
      </div>
    </Page>
  );
}

// The walk scrolls a part to reach what is far down in it, and undoes that: the page looks as before.
// desk: rest
// desk: scrolled rest: "Rows", step 1 [Rows=100]
// desk: scrolled rest: "Rows", step 2 [Rows=200]
// desk: scrolled rest: "Rows", step 3 [Rows=223]
// desk: open "Far"
// desk: closed again "Far"
export function FarDownInAPart() {
  const [open, set] = React.useState(false);
  useEscape(() => set(false));
  return (
    <Page>
      <div aria-label="Rows" style={{ height: 100, overflow: "auto", width: 300, flex: "none" }}>
        <div style={{ height: 300 }}>Rows</div>
        <button style={{ display: "block", height: 21 }} aria-haspopup="dialog" aria-expanded={open} onClick={() => set(true)}>Far</button>
      </div>
      {open && <p>Shown</p>}
    </Page>
  );
}

// The page's clock stands still at one date, so what shows the time is the same in every run.
// desk: rest
// desk: open "2026-01-15T10:00:00.000Z"
// desk: closed again "2026-01-15T10:00:00.000Z"
export function ShowsTheTime() {
  const [at] = React.useState(() => new Date().toISOString());
  const [open, set] = React.useState(false);
  useEscape(() => set(false));
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={open} onClick={() => set(true)}>{at}</button>
      {open && <p>Shown</p>}
    </Page>
  );
}

// What closes leaves by a movement of the stylesheet, and is taken out when that has ended. The page's clock does not move it.
// desk: rest
// desk: open "Leaves"
// desk: closed again "Leaves"
export function LeavesByAMovement() {
  const [open, set] = React.useState<boolean>();
  const part = React.useRef<HTMLParagraphElement>(null);
  useEscape(() => set((was) => was && false));
  React.useEffect(() => {
    if (open === false) void Promise.all(part.current!.getAnimations().map((a) => a.finished)).then(() => set(undefined));
  }, [open]);
  return (
    <Page>
      <style>{"@keyframes walk-leave { to { color: gray } } .walk-leaves { animation: walk-leave 400ms !important }"}</style>
      <button aria-haspopup="dialog" aria-expanded={!!open} onClick={() => set(true)}>Leaves</button>
      {open !== undefined && <p ref={part} className={open ? undefined : "walk-leaves"}>Shown</p>}
    </Page>
  );
}

// The walk scrolls to reach the opener, and that moves everything in the part. Nothing opens all the same.
// desk: rest
// desk: scrolled rest: "Rows", step 1 [Rows=100]
// desk: scrolled rest: "Rows", step 2 [Rows=200]
// desk: scrolled rest: "Rows", step 3 [Rows=223]
// desk! opened nothing · open "Dead"
export const DeadFarDownInAPart = () => (
  <Page>
    <div aria-label="Rows" style={{ height: 100, overflow: "auto", width: 300, flex: "none" }}>
      <div style={{ height: 300 }}>Rows</div>
      <button style={{ display: "block", height: 21 }} aria-expanded="false">Dead</button>
    </div>
  </Page>
);

// A bar that stands still lies on the opener: to press it, the page must be scrolled, and that is undone.
// desk: rest
// desk: scrolled rest: the page, step 1 [the page=800]
// desk: scrolled rest: the page, step 2 [the page=910]
// desk: open "Low" @0,374
// desk: closed again "Low"
// desk: scrolled open "Low": the page, step 1 [the page=910]
export function UnderABar() {
  const [open, set] = React.useState(false);
  useEscape(() => set(false));
  return (
    <Page>
      <div style={{ height: 738, flex: "none" }}>Top</div>
      <button style={{ height: 24, flex: "none" }} aria-haspopup="dialog" aria-expanded={open} onClick={() => set(true)}>Low</button>
      <div style={{ height: 900, flex: "none" }}>{open && "Shown"}</div>
      <div style={{ position: "fixed", insetInline: 0, bottom: 0, height: 60, background: "silver" }}>Bar</div>
    </Page>
  );
}

// It closes when the page scrolls. What is deeper in it is walked all the same.
// desk: rest
// desk: scrolled rest: the page, step 1 [the page=763]
// desk: open "Menu"
// desk: closed again "Menu"
// desk: scrolled open "Menu": the page, step 1 [the page=763]
// desk: deeper "Menu" > "Sub"
// desk: scrolled deeper "Menu" > "Sub": the page, step 1 [the page=763]
// desk: closed again "Menu" > "Sub"
export function ClosesOnScroll() {
  const [depth, set] = React.useState(0);
  useEscape(() => set((d) => Math.max(0, d - 1)));
  React.useEffect(() => {
    const on = () => set(0);
    window.addEventListener("scroll", on);
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <Page>
      <button style={{ flex: "none", height: 23 }} aria-haspopup="dialog" aria-expanded={depth > 0} onClick={() => set(1)}>Menu</button>
      <div style={{ height: 1500, flex: "none" }}>
        {depth > 0 && <button aria-haspopup="dialog" aria-expanded={depth > 1} onClick={() => set(2)}>Sub</button>}
        {depth > 1 && <p>Shown</p>}
      </div>
    </Page>
  );
}

// More than a thousand things open: no key of theirs is used again for what opens inside.
// desk: rest
// desk: open "Many"
// desk: closed again "Many"
// desk: deeper "Many" > "In"
// desk: closed again "Many" > "In"
export function BringsMany() {
  const [depth, set] = React.useState(0);
  useEscape(() => set((d) => Math.max(0, d - 1)));
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={depth > 0} onClick={() => set(1)}>Many</button>
      {depth > 0 && (
        <div>
          <button aria-haspopup="dialog" aria-expanded={depth > 1} onClick={() => set(2)}>In</button>
          {depth > 1 && <section><p>Shown</p></section>}
          <div style={{ width: 300, overflow: "hidden", height: 20 }}>{Array.from({ length: 700 }, (_, i) => <span key={i}>{i}</span>)}</div>
        </div>
      )}
    </Page>
  );
}

// Two openers, one inside the other: only the inner one is pressed, and the other is said.
// desk: rest
// desk: open "Actions"
// desk: closed again "Actions"
// desk! not pressed, one opener is inside another · open "Row"
export function OneInsideAnother() {
  const [open, set] = React.useState("");
  useEscape(() => set(""));
  return (
    <Page>
      <div role="row" aria-label="Row" aria-haspopup="dialog" aria-expanded={open === "row"} onClick={() => set("row")}>
        Name <button aria-haspopup="menu" aria-expanded={open === "menu"} onClick={(e) => (e.stopPropagation(), set("menu"))}>Actions</button>
      </div>
      {open && <p>{open}</p>}
    </Page>
  );
}

// Our buttons take no pointer while they are disabled.
// desk: rest
// desk! disabled, not pressed · open "Locked"
export const DisabledWithoutThePointer = () => (
  <Page>
    <button aria-haspopup="menu" aria-expanded="false" disabled style={{ pointerEvents: "none" }}>Locked</button>
  </Page>
);

// The second opener is pressed on a page loaded anew, and the page starts at the same moment again.
// desk: rest
// desk: open "First"
// desk: still open "First"
// desk! still open · still open "First"
// desk! opened nothing · open "Second"
export function TheSameMomentAgain() {
  const [at] = React.useState(() => new Date().toISOString());
  const [open, set] = React.useState(false);
  return (
    <Page>
      <p>{at}</p>
      <button aria-haspopup="dialog" aria-expanded={open} onClick={() => set(true)}>First</button>
      {open && <p>Stays</p>}
      <button aria-expanded="false">Second</button>
    </Page>
  );
}

// What unfolds in its place says so with aria-expanded alone, or is a `summary`: it is pressed again. Escape would not do it.
// desk: rest
// desk: open "Section"
// desk: closed again "Section"
// desk: open "More facts"
// desk: closed again "More facts"
export function UnfoldsInItsPlace() {
  const [open, set] = React.useState(false);
  return (
    <Page>
      <button aria-expanded={open} onClick={() => set((was) => !was)}>Section</button>
      {open && <p>Shown</p>}
      <details>
        <summary>More facts</summary>
        <p>Built in 2026</p>
      </details>
    </Page>
  );
}

// What opens over the page and says only aria-expanded is pressed again too: once, with nothing tried before it. A trial of
// a press closes such a panel by itself, and the press would then open it anew.
// desk: rest
// desk: open "Places"
// desk: closed again "Places"
export function PanelSaidAsUnfolding() {
  const [open, set] = React.useState(false);
  const panel = React.useRef<HTMLDivElement>(null);
  const wasOpen = React.useRef(false);
  React.useEffect(() => {
    const on = (event: Event) => set((event as ToggleEvent).newState === "open");
    const at = panel.current!;
    at.addEventListener("toggle", on);
    return () => at.removeEventListener("toggle", on);
  }, []);
  return (
    <Page>
      <button aria-expanded={open} onPointerDown={() => (wasOpen.current = panel.current!.matches(":popover-open"))} onClick={() => panel.current!.togglePopover(!wasOpen.current)}>
        Places
      </button>
      <div ref={panel} popover="auto">
        <p>A place</p>
      </div>
    </Page>
  );
}

// A combobox has a popup of itself: it gets Escape, and pressing it again would leave it open.
// desk: rest
// desk: open "Country"
// desk: closed again "Country"
export function ComboboxSaysOnlyExpanded() {
  const [open, set] = React.useState(false);
  useEscape(() => set(false));
  return (
    <Page>
      <input role="combobox" aria-label="Country" aria-expanded={open} onClick={() => set(true)} />
      {open && <p>Austria</p>}
    </Page>
  );
}

// What was there before comes back as a new element when the panel opens. That is not something the step brought.
// desk: rest
// desk: open "Draw anew"
// desk: closed again "Draw anew"
export function DrawnAnew() {
  const [open, set] = React.useState(false);
  const [times, again] = React.useState(0);
  useEscape(() => set(false));
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={open} onClick={() => (set(true), again(times + 1))}>Draw anew</button>
      <p key={times}>The same words</p>
      {open && <p>Shown</p>}
    </Page>
  );
}

// A tab is not closed: choosing it gives `open` and no `closed again`.
// desk: rest
// desk: open "Two"
// desk: open "Three"
export function ChoosesATab() {
  const [at, set] = React.useState("One");
  return (
    <Page>
      <div role="tablist">
        {["One", "Two", "Three"].map((name) => (
          <button key={name} role="tab" aria-selected={at === name} onClick={() => set(name)}>{name}</button>
        ))}
      </div>
      <div role="tabpanel">{at}</div>
    </Page>
  );
}

// An element is known by its role, its words and its number among all with both, shown or not. A button that opens nothing
// takes a number too. Where two openers would be written alike, the role is written.
// desk: rest
// desk: open "Add" #2
// desk: closed again "Add" #2
// desk: open button "Sort"
// desk: closed again button "Sort"
// desk: open tab "Sort"
export function KnownByRole() {
  const [open, set] = React.useState("");
  useEscape(() => set(""));
  return (
    <Page>
      <button hidden>Add</button>
      <button aria-haspopup="menu" aria-expanded={open === "add"} onClick={() => set("add")}>Add</button>
      <button aria-haspopup="menu" aria-expanded={open === "sort"} onClick={() => set("sort")}>Sort</button>
      <button role="tab" aria-selected={open === "tab"} onClick={() => set("tab")}>Sort</button>
      {open && <p>{open}</p>}
    </Page>
  );
}

// Every 100 ms it flips twice and is back: two readings are the same, and the tree has changed between them.
// desk: rest
// desk! not at rest · rest
export function FlipsAndIsBack() {
  const part = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    // Written straight on the element: React would take two changes at once for none.
    const beat = setInterval(() => part.current!.toggleAttribute("data-on"), 50);
    return () => clearInterval(beat);
  }, []);
  return (
    <Page>
      <div ref={part}>Flips</div>
    </Page>
  );
}

// Every frame says where the page is scrolled to, not only the scrolled ones.
// desk: rest @0,300
// desk: scrolled rest: the page, step 1 [the page=1100]
// desk: scrolled rest: the page, step 2 [the page=1900]
// desk: scrolled rest: the page, step 3 [the page=2700]
export function ScrollsItself() {
  React.useEffect(() => window.scrollTo(0, 300), []);
  return (
    <Page>
      <div style={{ height: 4000, flex: "none" }}>Long</div>
    </Page>
  );
}

// desk: rest
// desk: scrolled rest: "Wide" sideways, step 1 [Wide sideways=200 the page sideways=0]
// desk: scrolled rest: "Wide" sideways, step 2 [Wide sideways=300 the page sideways=0]
// desk: scrolled rest: the page sideways, step 1 [Wide sideways=300 the page sideways=736]
export const ScrollsSideways = () => (
  <Page>
    <div aria-label="Wide" style={{ width: 200, overflow: "auto", flex: "none" }}>
      <div style={{ width: 500 }}>Columns</div>
    </div>
    <div style={{ width: 2000, flex: "none" }}>Broad</div>
  </Page>
);

// What lies behind a modal cannot be scrolled, so it is not: only what is in the window over it.
// desk: rest
// desk: scrolled rest: "Behind", step 1 [Behind=60]
// desk: scrolled rest: "Behind", step 2 [Behind=120]
// desk: scrolled rest: "Behind", step 3 [Behind=180]
// desk: open "Ask"
// desk: closed again "Ask"
// desk: scrolled open "Ask": "Inside", step 1 [Inside=60]
// desk: scrolled open "Ask": "Inside", step 2 [Inside=120]
// desk: scrolled open "Ask": "Inside", step 3 [Inside=180]
export function ScrollsOverAModal() {
  const window_ = React.useRef<HTMLDialogElement>(null);
  return (
    <Page>
      <button aria-haspopup="dialog" onClick={() => window_.current!.showModal()}>Ask</button>
      <div aria-label="Behind" style={{ height: 60, width: 200, overflow: "auto", flex: "none" }}>
        <div style={{ height: 300 }}>Behind</div>
      </div>
      <dialog ref={window_}>
        <div aria-label="Inside" style={{ height: 60, width: 200, overflow: "auto" }}>
          <div style={{ height: 300 }}>Inside</div>
        </div>
      </dialog>
    </Page>
  );
}

// What is inert cannot be pressed by a person, and is not tried.
// desk: rest
export const Inert = () => (
  <Page>
    <div inert>
      <button aria-expanded="false">Asleep</button>
    </div>
  </Page>
);

// A `summary` that is open already is not pressed: it would close.
// desk: rest
export const OpenSummary = () => (
  <Page>
    <details open>
      <summary>Shown from the start</summary>
      <p>Facts</p>
    </details>
  </Page>
);

// What opens by pointing and is not marked is counted by kind. What a sample marks is walked, and is not counted.
// desk: rest
// desk: open "Marked"
// desk: closed again "Marked"
// desk! not pointed at · tooltip: button "Help"
// desk! not pointed at · hover card: link "Sam Field"
// desk! not pointed at · chart: img "Hours"
export function NotPointedAt() {
  const [open, set] = React.useState(false);
  useEscape(() => set(false));
  return (
    <Page>
      <button data-8gn1-tooltip-trigger="">Help</button>
      <button data-8gn1-tooltip-trigger="" style={{ display: "none" }}>Gone</button>
      <span data-8gn1-tooltip-trigger="" data-sample-trigger="hover" onPointerEnter={() => set(true)}>Marked</span>
      <a data-8gn1-hover-card-trigger="" href="#sam">Sam Field</a>
      <div data-8gn1-bar-chart="" role="img" aria-label="Hours" style={{ width: 200, height: 40, background: "gray" }} />
      {open && <p role="tooltip">Shown</p>}
    </Page>
  );
}

// Our Density writes its own name without its options, so the walk writes them on it before each reading. That is the
// walk's own writing and not a change of the page: the page is at rest.
// desk: rest
export const TheWalksOwnWriting = () => (
  <Page>
    <Density value="compact">Close rows</Density>
  </Page>
);

// The same with words that change and are back, and with an element that comes and goes.
// desk: rest
// desk! not at rest · rest
export function FlipsItsWords() {
  const part = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const words = part.current!.firstChild as Text;
    const beat = setInterval(() => (words.data = words.data === "On" ? "Off" : "On"), 50);
    return () => clearInterval(beat);
  }, []);
  return (
    <Page>
      <div ref={part}>On</div>
    </Page>
  );
}

// desk: rest
// desk! not at rest · rest
export function FlipsAnElement() {
  const part = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const more = document.createElement("i");
    const beat = setInterval(() => (more.isConnected ? more.remove() : part.current!.append(more)), 50);
    return () => clearInterval(beat);
  }, []);
  return (
    <Page>
      <div ref={part}>Flips</div>
    </Page>
  );
}

// What is pointed at gets Escape, also where it says that it is expanded: a press would do something else. Its words are
// written over two lines.
// desk: rest
// desk: open "Crew facts"
// desk: closed again "Crew facts"
export function PointedSaysExpanded() {
  const [open, set] = React.useState(false);
  useEscape(() => set(false));
  return (
    <Page>
      <button data-sample-trigger="hover" aria-expanded={open} onPointerEnter={() => set(true)}>{"Crew\n  facts"}</button>
      {open && <p>Built in 2026</p>}
    </Page>
  );
}

// The stylesheet turns it for ever, also with reduced motion. Nothing changes in the tree, but its box does.
// desk: rest
// desk! not at rest · rest
export const TurnsForEver = () => (
  <Page>
    <style>{"@keyframes walk-turn { to { transform: rotate(360deg) } } .walk-turns { animation: walk-turn 1300ms linear infinite !important }"}</style>
    <div className="walk-turns" style={{ width: 40, height: 10, background: "gray" }} />
  </Page>
);

// It writes the same value again and again. The browser tells of each writing, and nothing changes: the page is at rest.
// desk: rest
export function WritesTheSameAgain() {
  const part = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const beat = setInterval(() => part.current!.setAttribute("data-on", "yes"), 50);
    return () => clearInterval(beat);
  }, []);
  return (
    <Page>
      <div ref={part} data-on="yes">Still</div>
    </Page>
  );
}

// It scrolls by itself and does not stop. No box moves on the page and nothing changes in the tree, but it is not at rest.
// phone: rest @0,399
// phone! not at rest · rest
// phone: scrolled rest: the page, step 1 [the page=0]
// phone! not at rest · scrolled rest: the page, step 1
// phone: scrolled rest: the page, step 2 [the page=7]
// phone! not at rest · scrolled rest: the page, step 2
// phone: scrolled rest: the page, step 3 [the page=0]
// phone! not at rest · scrolled rest: the page, step 3
export function ScrollsForEver() {
  React.useEffect(() => {
    const beat = setInterval(() => window.scrollTo(0, window.scrollY > 900 ? 0 : window.scrollY + 7), 16);
    return () => clearInterval(beat);
  }, []);
  return (
    <Page>
      <div style={{ height: 3000, flex: "none" }}>Long</div>
    </Page>
  );
}

// It listens to its own tree. The walk writes the name of a component on it once, not at each reading, so it comes to rest.
// desk: rest
export function ListensToItsTree() {
  const part = React.useRef<HTMLDivElement>(null), said = React.useRef<HTMLParagraphElement>(null);
  React.useEffect(() => {
    let times = 0;
    const observer = new MutationObserver(() => (said.current!.textContent = `Changed ${++times}`));
    observer.observe(part.current!, { subtree: true, attributes: true });
    return () => observer.disconnect();
  }, []);
  return (
    <Page>
      <div ref={part}><Density value="compact">Close rows</Density></div>
      <p ref={said}>Changed 0</p>
    </Page>
  );
}

// The pointer stays on the opener after the press, and what shows by that alone was not opened: the first by the stylesheet,
// the second by the page.
// desk: rest
// desk: open "Menu"
// desk: closed again "Menu"
// desk: open "Section"
// desk: closed again "Section"
// desk! looks otherwise after Escape · closed again "Menu"
// desk! looks otherwise after pressing again · closed again "Section"
export function ShowsATipUnderThePointer() {
  const [open, set] = React.useState("");
  const [tip, show] = React.useState(false);
  useEscape(() => set(""));
  return (
    <Page>
      <style>{".walk-tip { display: none } button:hover + .walk-tip { display: block }"}</style>
      <button aria-haspopup="menu" aria-expanded={open === "menu"} onClick={() => set("menu")}>Menu</button>
      <span className="walk-tip">Opens the menu</span>
      <button aria-expanded={open === "section"} onPointerEnter={() => show(true)} onPointerLeave={() => show(false)} onClick={() => set(open ? "" : "section")}>Section</button>
      {tip && <span>Opens the section</span>}
      {open && <p>Shown: {open}</p>}
    </Page>
  );
}

// What unfolds lies on its opener, so it cannot be pressed again. That is said, though nothing was tried before the press.
// desk: rest
// desk: open "Places"
// desk! could not press · closed again "Places" (something lies on it)
export function LiesOnItsOpener() {
  const [open, set] = React.useState(false);
  return (
    <Page>
      <div style={{ position: "relative" }}>
        <button aria-expanded={open} onClick={() => set((was) => !was)}>Places</button>
        {open && <div style={{ position: "absolute", inset: -4, width: 200, height: 80, background: "white" }}>A place</div>}
      </div>
    </Page>
  );
}

// `aria-haspopup="false"` says that there is no popup: what it unfolds is pressed again. Escape would not do it.
// desk: rest
// desk: open "Facts"
// desk: closed again "Facts"
export function SaysNoPopup() {
  const [open, set] = React.useState(false);
  return (
    <Page>
      <button aria-haspopup="false" aria-expanded={open} onClick={() => set((was) => !was)}>Facts</button>
      {open && <p>Shown</p>}
    </Page>
  );
}

// After Escape the panel is there still, as the same element, in another place.
// desk: rest
// desk: open "Move"
// desk: still open "Move"
// desk! still open · still open "Move"
export function StaysAndMoves() {
  const [at, set] = React.useState(0);
  useEscape(() => set((was) => (was ? 2 : 0)));
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={at > 0} onClick={() => set(1)}>Move</button>
      {at > 0 && <p style={{ marginLeft: at * 20 }}>Shown</p>}
    </Page>
  );
}

// After Escape the panel is there still, built anew: another element that looks the same.
// desk: rest
// desk: open "Build anew"
// desk: still open "Build anew"
// desk! still open · still open "Build anew"
export function StaysBuiltAnew() {
  const [times, set] = React.useState(0);
  useEscape(() => set((was) => was && was + 1));
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={times > 0} onClick={() => set(1)}>Build anew</button>
      {times > 0 && <p key={times}>Shown</p>}
    </Page>
  );
}

// The step brings nothing new: it changes what is there. After Escape the change is there still.
// desk: rest
// desk: open "Rename"
// desk: still open "Rename"
// desk! still open · still open "Rename"
export function ChangesWhatIsThere() {
  const [open, set] = React.useState(false);
  return (
    <Page>
      <button aria-haspopup="dialog" aria-expanded={open} onClick={() => set(true)}>Rename</button>
      <p>{open ? "Editing the name" : "The name"}</p>
    </Page>
  );
}

// What unfolds pushes its opener out of its part. The walk scrolls to press it again, and puts that back: the part stands
// as it did before the first press, and nothing is said.
// desk: rest
// desk: scrolled rest: "Long", step 1 [Long=200]
// desk: scrolled rest: "Long", step 2 [Long=343]
// desk: open "Deep"
// desk: closed again "Deep"
// desk: scrolled open "Deep": "Long", step 1 [Long=543]
// desk: scrolled open "Deep": "Long", step 2 [Long=743]
export function PushesItsOpenerAway() {
  const [open, set] = React.useState(false);
  return (
    <Page>
      <div aria-label="Long" style={{ height: 200, overflow: "auto", width: 300, flex: "none", overflowAnchor: "none" }}>
        <div style={{ height: 500 }}>Rows</div>
        {open && <div style={{ height: 400 }}>More rows</div>}
        <button aria-expanded={open} onClick={() => set((was) => !was)} style={{ display: "block" }}>Deep</button>
        <div style={{ height: 20 }} />
      </div>
    </Page>
  );
}

// A mark around several openers: the marked one is pressed, and each opener inside it is said.
// desk: rest
// desk: open "OneTwo"
// desk: closed again "OneTwo"
// desk! not pressed, one opener is inside another · open "One"
// desk! not pressed, one opener is inside another · open "Two"
export function MarkAroundTwo() {
  const [open, set] = React.useState(false);
  useEscape(() => set(false));
  return (
    <Page>
      {open && <p>Tools</p>}
      <div data-sample-trigger onClick={() => set(true)} style={{ padding: 40, width: 300 }}>
        <button aria-haspopup="menu" aria-expanded="false" style={{ display: "block" }}>One</button>
        <button aria-haspopup="menu" aria-expanded="false" style={{ display: "block" }}>Two</button>
      </div>
    </Page>
  );
}

// What is inert cannot be scrolled by anyone.
// desk: rest
export const InertScrolls = () => (
  <Page>
    <div inert aria-label="Old" style={{ height: 80, overflow: "auto", width: 200, flex: "none" }}>
      <div style={{ height: 300 }}>Rows</div>
    </div>
  </Page>
);

// The opener is in view at the first press and out of it at the second: what the walk scrolls for the second press is put
// back, and nothing is said.
// desk: rest
// desk: scrolled rest: "Short", step 1 [Short=100]
// desk: scrolled rest: "Short", step 2 [Short=123]
// desk: open "Near"
// desk: closed again "Near"
// desk: scrolled open "Near": "Short", step 1 [Short=100]
// desk: scrolled open "Near": "Short", step 2 [Short=200]
// desk: scrolled open "Near": "Short", step 3 [Short=300]
export function LeavesAfterTheFirstPress() {
  const [open, set] = React.useState(false);
  return (
    <Page>
      <div aria-label="Short" style={{ height: 100, overflow: "auto", width: 300, flex: "none", overflowAnchor: "none" }}>
        {open && <div style={{ height: 400 }}>More rows</div>}
        <button aria-expanded={open} onClick={() => set((was) => !was)} style={{ display: "block" }}>Near</button>
        <div style={{ height: 200 }}>Rows</div>
      </div>
    </Page>
  );
}
