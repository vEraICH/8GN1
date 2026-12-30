// Pages that try the walk (drawn/steps.mjs): each holds one thing a walk can get wrong. The lines above a page say what
// the walk must give for it, through each camera that is named:
//   // desk: <the name of a frame>   in the order the frames come; a scrolled frame ends with where everything stands
//   // desk! <what> · <frame>        a line about a step, in the run's last lines
// A camera that is not named above a page is not compared. `drawn/draw.mjs` runs them with our samples.
import * as React from "react";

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
      <button aria-expanded={open} onClick={() => set(true)}>Flash</button>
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
      <button aria-expanded={open} onClick={() => set(true)}>Below</button>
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
      <button aria-expanded={depth > 0} onClick={() => set(1)}>Panel</button>
      {depth > 0 && (
        <div role="dialog" aria-label="Panel">
          <button aria-expanded={depth > 1} onClick={() => set(2)}>More</button>
          <button aria-haspopup="menu" aria-expanded="false">Dead</button>
          {depth > 1 && (
            <div>
              {/* Two steps and no further: this one is not walked. */}
              <button aria-expanded={third} onClick={() => more(true)}>Third</button>
              {third && <p>Too deep</p>}
            </div>
          )}
        </div>
      )}
    </Page>
  );
}

// desk: rest
// desk: open "Details"
// desk: closed again "Details"
// desk: open "Other"
// desk: closed again "Other"
// desk! looks otherwise after Escape · closed again "Details"
export function EscapeDoesNotClose() {
  const [details, set] = React.useState(false);
  const [other, show] = React.useState(false);
  useEscape(() => show(false));
  return (
    <Page>
      <button aria-expanded={details} onClick={() => set(!details)}>Details</button>
      {details && <p>Stays</p>}
      <button aria-expanded={other} onClick={() => show(true)}>Other</button>
      {other && <p>Goes</p>}
    </Page>
  );
}

// desk: rest
// desk: open "Search"
// desk: closed again "Search"
// desk! looks otherwise after Escape · closed again "Search"
export function TakesTheFocus() {
  const [open, set] = React.useState(false);
  const away = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (open) away.current?.focus();
  }, [open]);
  return (
    <Page>
      <button aria-expanded={open} onClick={() => set(true)}>Search</button>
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
        <button key={n} className={n === 1 ? "walk-wide-only" : undefined} aria-expanded={which === n} onClick={() => set(n)}>Add</button>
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
      <button aria-expanded={open} onClick={() => set(true)}>Ghost</button>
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
      <button aria-expanded={!!open} onClick={() => set(true)}>Kept</button>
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
      <button aria-expanded={open} onClick={() => (set(true), part.current!.scrollTo({ top: 50 }))}>Jump</button>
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
        <button style={{ display: "block", height: 21 }} aria-expanded={open} onClick={() => set(true)}>Far</button>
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
      <button aria-expanded={open} onClick={() => set(true)}>{at}</button>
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
      <button aria-expanded={!!open} onClick={() => set(true)}>Leaves</button>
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
// desk: open "Low"
// desk: closed again "Low"
// desk: scrolled open "Low": the page, step 1 [the page=910]
export function UnderABar() {
  const [open, set] = React.useState(false);
  useEscape(() => set(false));
  return (
    <Page>
      <div style={{ height: 738, flex: "none" }}>Top</div>
      <button style={{ height: 24, flex: "none" }} aria-expanded={open} onClick={() => set(true)}>Low</button>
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
      <button style={{ flex: "none", height: 23 }} aria-expanded={depth > 0} onClick={() => set(1)}>Menu</button>
      <div style={{ height: 1500, flex: "none" }}>
        {depth > 0 && <button aria-expanded={depth > 1} onClick={() => set(2)}>Sub</button>}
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
      <button aria-expanded={depth > 0} onClick={() => set(1)}>Many</button>
      {depth > 0 && (
        <div>
          <button aria-expanded={depth > 1} onClick={() => set(2)}>In</button>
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
      <div role="row" aria-label="Row" aria-expanded={open === "row"} onClick={() => set("row")}>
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
// desk: closed again "First"
// desk! looks otherwise after Escape · closed again "First"
// desk! opened nothing · open "Second"
export function TheSameMomentAgain() {
  const [at] = React.useState(() => new Date().toISOString());
  const [open, set] = React.useState(false);
  return (
    <Page>
      <p>{at}</p>
      <button aria-expanded={open} onClick={() => set(true)}>First</button>
      {open && <p>Stays</p>}
      <button aria-expanded="false">Second</button>
    </Page>
  );
}
