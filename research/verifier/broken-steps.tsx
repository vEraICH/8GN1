// Pages for the promises that hold across a step and across cameras, 9 to 14 (src/promises/steps.rs): for each promise pages
// that break it, and right pages that come close. `drawn/draw.mjs` walks them as samples. The lines above a page say
// everything that must be reported about it, through any camera and in any of its frames: MAYBE for "may be" (all of 9 to 14
// are), FAULT for certain, then the promise, then the cameras. RIGHT: nothing at all.
import * as React from "react";
import { Pagination, Popover, PopoverContent, PopoverTrigger, Shell, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavItem, Toast, Tooltip, TooltipContent, TooltipTrigger, ToastProvider, ToastTitle, ToastViewport, TooltipProvider } from "@8gn1/ui";

const PHONE = "@media (max-width: 639px) { .desk-only { display: none !important } } @media (min-width: 640px) { .phone-only { display: none !important } }";

function Page({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div data-sample-ready style={{ padding: 16, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 16, ...style }}>
      <style>{PHONE}</style>
      {children}
    </div>
  );
}
/** A button that keeps every promise by itself: large enough for a finger, and painted. */
const Big = React.forwardRef<HTMLButtonElement, React.ComponentProps<"button">>(({ style, ...props }, ref) => (
  <button ref={ref} style={{ minHeight: 48, minWidth: 48, padding: "0 16px", background: "#ddd", ...style }} {...props} />
));
const PANEL: React.CSSProperties = { position: "absolute", top: "100%", left: 0, width: 220, background: "#eee", zIndex: 1 };

type Opened = { close: () => void };
/**
 * A button that says it has a popup, and what opens from it. Escape closes it and gives the focus back, as `aria-haspopup`
 * promises. `popup` is what the button says it opens.
 */
function Opener({
  label,
  popup = "menu",
  children,
  stays,
  onClose,
  onOpen,
  wrap,
  button,
}: {
  label: React.ReactNode;
  popup?: "menu" | "dialog" | "listbox";
  children: (it: Opened) => React.ReactNode;
  /** Escape does not close it. */
  stays?: boolean;
  onClose?: () => void;
  onOpen?: () => void;
  wrap?: React.CSSProperties;
  button?: React.ComponentProps<"button">;
}) {
  const [open, set] = React.useState(false);
  const at = React.useRef<HTMLButtonElement>(null);
  const close = () => {
    set(false);
    at.current?.focus({ preventScroll: true });
    onClose?.();
  };
  // The one opened last holds the focus, so it hears Escape first.
  const hear = (e: React.KeyboardEvent) => e.key === "Escape" && open && !stays && (e.stopPropagation(), close());
  return (
    <div style={{ position: "relative", ...wrap }} onKeyDown={hear}>
      <Big ref={at} aria-haspopup={popup} aria-expanded={open} {...button} onClick={() => (set(!open), onOpen?.())}>
        {label}
      </Big>
      {open && children({ close })}
    </div>
  );
}
const Menu = ({ style, items = ["Rename", "Archive"] }: { style?: React.CSSProperties; items?: string[] }) => (
  <div role="menu" aria-label="Actions" style={{ ...PANEL, ...style }}>
    {items.map((item) => (
      <Big key={item} role="menuitem" style={{ display: "block", width: "100%" }}>
        {item}
      </Big>
    ))}
  </div>
);
const Below = () => <p style={{ margin: 0 }}>Twelve berths are free</p>;

// ---------------------------------------------------------------- 9. What opens touches what opened it, and does not cover it.

// RIGHT
export const MenuUnderItsButton = () => (
  <Page>
    <Opener label="Actions">{() => <Menu />}</Opener>
    <Below />
  </Page>
);
// With no room below, the menu stands above its button.
// RIGHT
export const MenuThatFlips = () => (
  <Page>
    <div style={{ height: "calc(100vh - 120px)", flex: "none" }}>The map</div>
    <Opener label="Actions">{() => <Menu style={{ top: "auto", bottom: "100%" }} />}</Opener>
  </Page>
);
// A dialog stands in the middle, far from its button.
// RIGHT
export const DialogInTheMiddle = () => (
  <Page>
    <Opener label="Settings" popup="dialog">
      {({ close }) => (
        <div role="dialog" aria-label="Settings" style={{ position: "fixed", inset: 0, margin: "auto", width: 240, height: 120, background: "#eee" }}>
          <Big onClick={close}>Done</Big>
        </div>
      )}
    </Opener>
  </Page>
);
// A menu that is a sheet at the foot of the window.
// RIGHT
export const SheetAtTheFoot = () => (
  <Page>
    <Opener label="Actions">{() => <Menu style={{ position: "fixed", top: "auto", bottom: 0, left: 0, right: 0, width: "auto" }} />}</Opener>
  </Page>
);
// With room on no side, the menu lies over its button and stays in the window.
// RIGHT
export const NoRoomAnywhere = () => (
  <Page>
    <div style={{ height: "calc(50vh - 60px)", flex: "none" }}>The map</div>
    <Opener label="Actions">
      {() => <Menu style={{ position: "fixed", top: 8, left: 8, right: 8, width: "auto", height: "calc(100vh - 16px)", overflow: "auto" }} />}
    </Opener>
  </Page>
);
// The popover of the library, read as a dialog and standing beside its button: it stands where it should.
// RIGHT
export const PopoverBesideItsButton = () => (
  <Page>
    <Popover>
      <PopoverTrigger asChild>
        <Big>Filters</Big>
      </PopoverTrigger>
      <PopoverContent aria-label="Filters">
        <Big>Only free berths</Big>
      </PopoverContent>
    </Popover>
  </Page>
);
// MAYBE touches-its-opener desk phone low large-text
export const PopoverFarAway = () => (
  <Page>
    <Popover>
      <PopoverTrigger asChild>
        <Big>Filters</Big>
      </PopoverTrigger>
      <PopoverContent aria-label="Filters" sideOffset={90} style={{ width: 200 }}>
        <Big>Free berths</Big>
      </PopoverContent>
    </Popover>
  </Page>
);
// MAYBE touches-its-opener desk phone low large-text
export const MenuFarFromItsButton = () => (
  <Page>
    <Opener label="Actions">{() => <Menu style={{ top: "calc(100% + 40px)" }} />}</Opener>
  </Page>
);
// A quarter of the button is under the menu: more than a line laid on a line, and not all of it.
// MAYBE touches-its-opener desk phone low large-text
export const MenuLapsItsButton = () => (
  <Page>
    <Opener label="Actions">{() => <Menu style={{ top: "calc(100% - 12px)" }} />}</Opener>
  </Page>
);
// MAYBE touches-its-opener desk phone low large-text
export const MenuOnItsButton = () => (
  <Page>
    <Opener label="Actions" wrap={{ marginTop: 8 }}>{() => <Menu style={{ top: 0 }} />}</Opener>
  </Page>
);
// The same one step deeper: the list of the menu's own item opens far from it.
// MAYBE touches-its-opener desk phone
export const InnerMenuFarAway = () => (
  <Page>
    <Opener label="Actions">
      {() => (
        <div role="menu" aria-label="Actions" style={PANEL}>
          <Opener label="Move to">{() => <Menu items={["North quay"]} style={{ top: "calc(100% + 60px)" }} />}</Opener>
        </div>
      )}
    </Opener>
  </Page>
);

// A field of several values has a frame of its own, and the list stands against that frame, far from the bare input.
// RIGHT
export const ListAgainstTheFieldsFrame = () => (
  <Page>
    <div style={{ height: 200, flex: "none" }}>The map</div>
    <Opener label="North" popup="listbox" wrap={{ border: "1px solid gray", paddingTop: 80, width: 260 }} button={{ role: "combobox" }}>
      {() => (
        <div role="listbox" aria-label="Quays" style={{ ...PANEL, top: "auto", bottom: "calc(100% + 4px)" }}>
          <Big role="option" aria-selected={false}>South</Big>
        </div>
      )}
    </Opener>
  </Page>
);

// The same with so many values that the field is higher than half the window.
// RIGHT
export const ListAgainstAHighField = () => (
  <Page>
    <div style={{ height: 60, flex: "none" }}>The map</div>
    <Opener label="North" popup="listbox" wrap={{ border: "1px solid gray", paddingTop: "51vh", width: 260 }} button={{ role: "combobox" }}>
      {() => (
        <div role="listbox" aria-label="Quays" style={{ ...PANEL, top: "auto", bottom: "calc(100% + 4px)" }}>
          <Big role="option" aria-selected={false}>South</Big>
        </div>
      )}
    </Opener>
  </Page>
);
// The field has a line of its own, so the card around it is not the field, and its list opens at the foot of the card.
// MAYBE touches-its-opener desk phone low large-text
export const FieldInACardAndItsListAtTheFoot = () => (
  <Page>
    <div style={{ position: "relative", border: "1px solid gray", padding: 16, width: 320, height: 320 }}>
      <Opener label="North" popup="listbox" wrap={{ position: "static" }} button={{ role: "combobox", style: { minHeight: 48, border: "1px solid gray" } }}>
        {() => (
          <div role="listbox" aria-label="Quays" style={{ ...PANEL, top: 240 }}>
            <Big role="option" aria-selected={false}>South</Big>
          </div>
        )}
      </Opener>
    </div>
  </Page>
);
// A card with a line around it that holds two fields: it is not the field, and the list at its foot stands far from it.
// MAYBE touches-its-opener desk phone low large-text
export const ListAtTheFootOfACardOfTwoFields = () => (
  <Page>
    <div style={{ position: "relative", border: "1px solid gray", padding: 16, width: 320, height: 320 }}>
      <Opener label="North" popup="listbox" wrap={{ position: "static" }} button={{ role: "combobox" }}>
        {() => (
          <div role="listbox" aria-label="Quays" style={{ ...PANEL, top: 240 }}>
            <Big role="option" aria-selected={false}>South</Big>
          </div>
        )}
      </Opener>
      <input aria-label="Berth" style={{ display: "block", width: 200, minHeight: 48, border: "1px solid gray" }} />
    </div>
  </Page>
);
// The same row with a line around it is seen as one control, and the menu stands against it.
// RIGHT
export const MenuAtTheOtherEndOfARowWithALine = () => (
  <Page style={{ alignItems: "stretch" }}>
    <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid gray" }}>
      <p style={{ margin: 0 }}>Berth 4</p>
      <Opener label="More" wrap={{ position: "static" }}>{() => <Menu style={{ width: 160 }} />}</Opener>
    </div>
  </Page>
);
// The menu is placed against the whole row, and its button stands at the other end of it.
// MAYBE touches-its-opener desk low
export const MenuAtTheOtherEndOfTheRow = () => (
  <Page style={{ alignItems: "stretch" }}>
    <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <p style={{ margin: 0 }}>Berth 4</p>
      <Opener label="More" wrap={{ position: "static" }}>{() => <Menu style={{ width: 160 }} />}</Opener>
    </div>
  </Page>
);
// A button in two parts: the menu of the second stands against the first.
// RIGHT
export const MenuOfASplitButton = () => (
  <Page>
    <div style={{ position: "relative", display: "flex" }}>
      <Big style={{ width: 160 }}>Save</Big>
      <Opener label="▾" wrap={{ position: "static" }}>{() => <Menu items={["Copy"]} style={{ width: 120 }} />}</Opener>
    </div>
  </Page>
);
// The button says which part is its own. The other one that comes with it is not asked to stand beside it.
// RIGHT
export const ItsOwnMenuAndAnother = () => (
  <Page>
    <Opener label="Actions" button={{ "aria-controls": "its-own" }}>
      {() => (
        <>
          <div id="its-own" role="menu" aria-label="Actions" style={PANEL}><Big role="menuitem">Rename</Big></div>
          <div role="listbox" aria-label="Used lately" style={{ position: "fixed", right: 8, bottom: 8, background: "#eee" }}><Big role="option" aria-selected={false}>Move</Big></div>
        </>
      )}
    </Opener>
  </Page>
);
function PointedAt() {
  const [on, set] = React.useState(false);
  return (
    <div style={{ position: "relative" }}>
      <Big data-sample-trigger="hover" aria-describedby={on ? "far-tip" : undefined} onPointerEnter={() => set(true)} onKeyDown={() => set(false)}>Tide</Big>
      {on && <div id="far-tip" role="tooltip" style={{ ...PANEL, width: 120, top: "calc(100% + 70px)" }}>High at noon</div>}
    </div>
  );
}
// MAYBE touches-its-opener desk phone low large-text
export const TooltipFarAway = () => (
  <Page>
    <PointedAt />
  </Page>
);

// ---------------------------------------------------------------- 10. What opens is whole inside the window.

// MAYBE opens-inside-the-window desk phone low large-text
// FAULT inside-the-window desk phone low large-text
export const MenuPastTheEdge = () => (
  <Page style={{ alignItems: "flex-end" }}>
    <Opener label="Actions">{() => <Menu style={{ position: "fixed", top: 64, left: "calc(100vw - 120px)" }} />}</Opener>
  </Page>
);
// MAYBE opens-inside-the-window desk phone low large-text
// MAYBE no-text-cut desk phone low large-text
// MAYBE easy-to-press phone
export const MenuCutByItsCard = () => (
  <Page>
    <div style={{ overflow: "clip", width: 260, height: 90, flex: "none" }}>
      <Opener label="Actions">{() => <Menu />}</Opener>
    </div>
  </Page>
);
// A dialog taller than the window, in a layer that scrolls: all of it is reached.
// RIGHT
export const TallDialogInALayerThatScrolls = () => (
  <Page>
    <Opener label="Terms" popup="dialog">
      {({ close }) => (
        <div style={{ position: "fixed", inset: 0, overflow: "auto", background: "#fff", zIndex: 2 }}>
          <div role="dialog" aria-label="Terms" style={{ margin: 8, height: 1400, background: "#eee" }}>
            <Big onClick={close}>Agree</Big>
          </div>
        </div>
      )}
    </Opener>
  </Page>
);

// It grows from the side where there is no room.
// MAYBE opens-inside-the-window desk phone low large-text
// FAULT inside-the-window desk phone low large-text
export const MenuPastTheLeft = () => (
  <Page>
    <Opener label="Actions">{() => <Menu style={{ left: "auto", right: 0 }} />}</Opener>
  </Page>
);
// Higher than a phone on its side, and nothing in it scrolls.
// MAYBE opens-inside-the-window low
export const MenuPastTheFoot = () => (
  <Page>
    <Opener label="Actions">{() => <Menu items={["Rename", "Archive", "Copy", "Move", "Share", "Print", "Export", "Delete"]} />}</Opener>
  </Page>
);
// A table that scrolls sideways cuts the menu of its last row at its foot.
// MAYBE opens-inside-the-window desk phone low large-text
export const MenuCutByATableThatScrolls = () => (
  <Page>
    <div role="group" aria-label="Boats" tabIndex={0} style={{ overflowX: "auto", width: 300, height: 90, flex: "none" }}>
      <Opener label="Actions">{() => <Menu />}</Opener>
    </div>
  </Page>
);
// One step deeper: the menu of an item leaves a phone on the right.
// MAYBE opens-inside-the-window phone
// MAYBE inside-the-window phone
export const InnerMenuPastAPhone = () => (
  <Page>
    <style>{"body { overflow-x: hidden }"}</style>
    <Opener label="Actions">
      {() => (
        <div role="menu" aria-label="Actions" style={PANEL}>
          <Opener label="Move to">{() => <Menu items={["North quay"]} style={{ top: 0, left: "100%" }} />}</Opener>
        </div>
      )}
    </Opener>
  </Page>
);

// ---------------------------------------------------------------- 11. When something opens, nothing else moves.

/** A button that unfolds what it says, in the flow of the page. It is pressed again to close. */
function Unfold({ label, children, onChange }: { label: string; children: React.ReactNode; onChange?: (open: boolean) => void }) {
  const [open, set] = React.useState(false);
  return (
    <div>
      <Big aria-expanded={open} onClick={() => (set(!open), onChange?.(!open))}>
        {label}
      </Big>
      {open && <div>{children}</div>}
    </div>
  );
}
// What is under an unfolded part makes room for it.
// RIGHT
export const UnfoldsAndPushesDown = () => (
  <Page>
    <Unfold label="Details">
      <p>Depth 3 metres</p>
      <p>Power and water</p>
    </Unfold>
    <Below />
    <details>
      <summary style={{ minHeight: 48 }}>Charges</summary>
      <p>Twelve a night</p>
    </details>
    <Below />
  </Page>
);
// One tab's panel is higher than the other's.
function Tabbed() {
  const [tab, set] = React.useState("Tides");
  return (
    <>
      <div role="tablist" aria-label="About" style={{ display: "flex", gap: 8 }}>
        {["Tides", "Charges"].map((name) => (
          <Big key={name} role="tab" aria-selected={tab === name} onClick={() => set(name)}>
            {name}
          </Big>
        ))}
      </div>
      {tab === "Tides" ? (
        <div role="tabpanel">
          <p>High at noon</p>
          <p>Low at six</p>
          <p>Springs on Friday</p>
        </div>
      ) : (
        <div role="tabpanel">
          <p>Twelve a night</p>
        </div>
      )}
    </>
  );
}
// RIGHT
export const TabsOfTwoHeights = () => (
  <Page>
    <Tabbed />
    <Below />
  </Page>
);
// The same panel says other words, and is higher for them.
function Rewritten() {
  const [long, set] = React.useState(false);
  return (
    <>
      <div role="tablist" aria-label="About" style={{ display: "flex", gap: 8 }}>
        <Big role="tab" aria-selected={!long} onClick={() => set(false)}>Short</Big>
        <Big role="tab" aria-selected={long} onClick={() => set(true)}>Long</Big>
      </div>
      <p style={{ width: 220 }}>{long ? "High water at noon, and again a little after midnight, with springs on Friday and on Saturday morning." : "High at noon"}</p>
    </>
  );
}
// RIGHT
export const TheSamePanelWithOtherWords = () => (
  <Page>
    <Rewritten />
    <Below />
  </Page>
);
// The page becomes long, the browser takes room for a scroll bar, and what stands in the middle gives way.
function GivesWay() {
  return (
    <Unfold label="All berths" onChange={(open) => (document.documentElement.style.scrollbarGutter = open ? "stable" : "")}>
      <div style={{ height: 1200, width: 200 }}>Berth one</div>
    </Unfold>
  );
}
// RIGHT
export const GivesWayForAScrollBar = () => (
  <Page style={{ alignItems: "center" }}>
    <p>The harbour</p>
    <GivesWay />
  </Page>
);
// A head that stays, and a button far down the page: the walk scrolls to it.
// RIGHT
export const StickyHeadAndAMenuFarDown = () => (
  <Page>
    <header style={{ position: "sticky", top: 0, background: "#eee", height: 48, alignSelf: "stretch", zIndex: 2 }}>8 GN 1 harbour</header>
    <div style={{ height: 1100, flex: "none" }}>Rows</div>
    <Opener label="Actions">{() => <Menu />}</Opener>
    <div style={{ height: 700, flex: "none" }}>More rows</div>
  </Page>
);
// A list that is a part of the page instead of lying over it.
// MAYBE nothing-else-moves desk phone low large-text
export const ListPushesThePage = () => (
  <Page>
    <Opener label="Boats" popup="listbox">
      {() => (
        <div role="listbox" aria-label="Boats" style={{ width: 220, background: "#eee" }}>
          <Big role="option" aria-selected={false}>Alba</Big>
        </div>
      )}
    </Opener>
    <Below />
  </Page>
);
function Nudges() {
  const [open, set] = React.useState(false);
  return (
    <>
      <Unfold label="Details" onChange={set}>
        <p>Depth 3 metres</p>
      </Unfold>
      <div style={{ position: "fixed", right: 16, top: open ? 22 : 16 }}>Berth 4</div>
    </>
  );
}
// Something that has nothing to make room for moves by 6 pixels.
// MAYBE nothing-else-moves desk phone low large-text
export const SomethingElseMoves = () => (
  <Page>
    <Nudges />
  </Page>
);
// A dialog that stands in the middle grows when something unfolds in it, and what is above moves up.
// MAYBE nothing-else-moves desk phone
export const DialogThatJumps = () => (
  <Page>
    <Opener label="Berth" popup="dialog">
      {({ close }) => (
        <div role="dialog" aria-label="Berth" style={{ position: "fixed", inset: 0, margin: "auto", width: 260, height: "fit-content", background: "#eee" }}>
          <p>Berth four</p>
          <Unfold label="Charges">
            <p>Twelve a night</p>
            <p>Two for water</p>
          </Unfold>
          <Big onClick={close}>Done</Big>
        </div>
      )}
    </Opener>
  </Page>
);

// What was pressed gives way to a field, and the list that opens says the same words as what left the page.
function EditsInPlace() {
  const [open, set] = React.useState(false);
  return (
    <div style={{ position: "relative" }} onKeyDown={(e) => e.key === "Escape" && set(false)}>
      {open ? (
        <input autoFocus aria-label="Owner" role="combobox" aria-expanded="true" defaultValue="Noor" style={{ minHeight: 48, width: 200 }} />
      ) : (
        <Big aria-haspopup="listbox" aria-label="Change the owner" onClick={() => set(true)}>
          Noor Salim
        </Big>
      )}
      {open && (
        <div role="listbox" aria-label="People" style={{ ...PANEL }}>
          <Big role="option" aria-selected={false}>Kit Marlow</Big>
          <Big role="option" aria-selected style={{ paddingLeft: 90 }}>Noor Salim</Big>
        </div>
      )}
    </div>
  );
}
// RIGHT
export const WordsThatGoIntoTheList = () => (
  <Page>
    <EditsInPlace />
  </Page>
);

const InTheMiddle = ({ close, label = "Settings", ...props }: { close: () => void; label?: string } & React.ComponentProps<"div">) => (
  <div role="dialog" aria-label={label} {...props} style={{ position: "fixed", zIndex: 5, inset: 0, margin: "auto", width: 200, height: 100, background: "#eee" }}>
    <Big onClick={close}>Done</Big>
  </div>
);
function CountsAndPushes() {
  const [n, set] = React.useState(0);
  return (
    <>
      <p style={{ margin: 0 }}>{`Open: ${n}`}</p>
      <Opener label="Boats" popup="listbox" onOpen={() => set(1)} onClose={() => set(0)}>
        {() => <div role="listbox" aria-label="Boats" style={{ width: 220, background: "#eee" }}><Big role="option" aria-selected={false}>Alba</Big></div>}
      </Opener>
    </>
  );
}
// A count above says another number, on one line as before: that is no room for what the list pushes down.
// MAYBE nothing-else-moves desk phone low large-text
export const ACountAndAPush = () => (
  <Page>
    <CountsAndPushes />
    <Below />
  </Page>
);
// Opening scrolls the page to its top: the person loses the place.
// MAYBE nothing-else-moves desk phone low large-text
export const ThePageJumpsOnOpen = () => (
  <Page>
    <div style={{ height: 1300, flex: "none" }}>Rows</div>
    <Opener label="Settings" popup="dialog" onOpen={() => window.scrollTo(0, 0)}>{({ close }) => <InTheMiddle close={close} />}</Opener>
    <div style={{ height: 900, flex: "none" }}>More rows</div>
  </Page>
);
// One part is open at a time. What the second folds is above it, and all from there down moves up. Closed again, the first
// stays folded.
function OneAtATime() {
  const [open, set] = React.useState("Tides");
  return ["Tides", "Charges", "Pilots"].map((name) => (
    <div key={name}>
      <Big aria-expanded={open === name} onClick={() => set(open === name ? "" : name)}>{name}</Big>
      {open === name && <p>{`About ${name}`}</p>}
    </div>
  ));
}
// The part that was open stays folded: that is how such a group works.
// RIGHT
export const OnePartAtATime = () => (
  <Page>
    <OneAtATime />
  </Page>
);
// The buttons and their parts side by side, with nothing around a pair, and no `aria-controls`.
function FlatGroup({ says, onChange }: { says?: boolean; onChange?: () => void }) {
  const [open, set] = React.useState("Tides");
  return (
    <div>
      {["Tides", "Charges"].map((name) => (
        <React.Fragment key={name}>
          <h3 style={{ margin: 0 }}>
            <Big aria-expanded={open === name} aria-controls={says ? `part-${name}` : undefined} onClick={() => (set(open === name ? "" : name), onChange?.())}>{name}</Big>
          </h3>
          {!says && open === name && <p>{`About ${name}`}</p>}
        </React.Fragment>
      ))}
      {says && ["Tides", "Charges"].map((name) => open === name && <p key={name} id={`part-${name}`}>{`About ${name}`}</p>)}
      <p>The harbour office</p>
    </div>
  );
}
// RIGHT
export const OneHeadingAtATime = () => (
  <Page>
    <FlatGroup />
  </Page>
);
// Each button says which part is its own, and the parts stand after both.
// RIGHT
export const OnePartThatItsButtonNames = () => (
  <Page>
    <FlatGroup says />
  </Page>
);
// The browser's own group of which one is open.
// RIGHT
export const OneDetailsAtATime = () => (
  <Page>
    <div style={{ width: 220 }}>
      {["Tides", "Charges"].map((name) => (
        <details key={name} name="berth" open={name === "Tides" || undefined}>
          <summary style={{ minHeight: 48 }}>{name}</summary>
          <p>{`About ${name}`}</p>
        </details>
      ))}
    </div>
    <Below />
  </Page>
);
function AndTheBanner() {
  const [chosen, set] = React.useState(false);
  return (
    <>
      <OneAtATimeThatSays onChange={() => set(true)} />
      {!chosen && <p style={{ margin: 0 }}>The harbour closes at ten</p>}
    </>
  );
}
function OneAtATimeThatSays({ onChange }: { onChange: () => void }) {
  const [open, set] = React.useState("Tides");
  return ["Tides", "Charges"].map((name) => (
    <div key={name}>
      <Big aria-expanded={open === name} onClick={() => (set(open === name ? "" : name), onChange())}>{name}</Big>
      {open === name && <p>{`About ${name}`}</p>}
    </div>
  ));
}
// A second thing left the page when the part opened, and it is not part of the group.
// MAYBE closes-as-it-was desk phone
export const OnePartAndABannerThatLeaves = () => (
  <Page>
    <AndTheBanner />
  </Page>
);
function AndAMove() {
  const [chosen, set] = React.useState(false);
  return (
    <>
      <OneAtATimeThatSays onChange={() => set(true)} />
      <p style={{ margin: 0, position: "relative", top: chosen ? 12 : 0 }}>Twelve berths are free</p>
    </>
  );
}
// Something below comes up by less than the room that the folded part gave back.
// MAYBE closes-as-it-was desk phone
export const OnePartAndSomethingMoves = () => (
  <Page>
    <AndAMove />
  </Page>
);
// The two parts stand in two columns, so only the page holds both. A notice in the first column leaves with the part.
function InTwoColumns() {
  const [open, set] = React.useState("Tides");
  const [read, setRead] = React.useState(false);
  return (
    <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
      {["Tides", "Charges"].map((name) => (
        <section key={name} style={{ width: 150 }}>
          <div>
            <Big aria-expanded={open === name} onClick={() => (set(open === name ? "" : name), setRead(true))}>{name}</Big>
            {open === name && <p>{`About ${name}`}</p>}
          </div>
          {name === "Tides" && !read && <p>The harbour closes at ten</p>}
        </section>
      ))}
    </div>
  );
}
// MAYBE closes-as-it-was desk phone
export const OnePartAndANoticeInItsColumn = () => (
  <Page>
    <InTwoColumns />
  </Page>
);
function AndTheSpaceUnder() {
  const [chosen, set] = React.useState(false);
  return (
    <>
      <div style={{ paddingBottom: chosen ? 0 : 30 }}>
        <OneAtATimeThatSays onChange={() => set(true)} />
      </div>
      <Below />
    </>
  );
}
// The group also loses the space at its end: what stands below comes up by more than the folded part gave back.
// MAYBE closes-as-it-was desk phone
export const OnePartAndTheSpaceUnderIt = () => (
  <Page>
    <AndTheSpaceUnder />
  </Page>
);
// Three parts of one height, and the second is open. The first folds what stands below it, the last what stands above.
function OneOfThree({ above, below, closing }: { above?: React.CSSProperties; below?: React.CSSProperties; closing?: boolean }) {
  const [open, set] = React.useState(["Charges"]);
  const [chosen, setChosen] = React.useState(false);
  const press = (name: string) => (setChosen(true), set(open.includes(name) ? [] : closing ? [...open, name] : [name]));
  return (
    <>
      <p style={{ margin: 0, position: "relative", ...(chosen && above) }}>The harbour</p>
      <div>
        {["Tides", "Charges", "Pilots"].map((name) => (
          <div key={name}>
            <Big aria-expanded={open.includes(name)} onClick={() => press(name)}>{name}</Big>
            {open.includes(name) && <div style={{ height: 60 }}>{`About ${name}`}</div>}
          </div>
        ))}
      </div>
      <p style={{ margin: 0, position: "relative", ...(chosen && below) }}>Twelve berths are free</p>
    </>
  );
}
// RIGHT
export const TheMiddlePartIsOpen = () => (
  <Page>
    <OneOfThree />
  </Page>
);
// What stands above the group has no part in it, also where it comes up by just the room.
// MAYBE nothing-else-moves desk phone low large-text
// MAYBE closes-as-it-was desk phone
export const OnePartAndSomethingAboveMoves = () => (
  <Page style={{ paddingTop: 80 }}>
    <OneOfThree above={{ top: -60 }} />
  </Page>
);
// What stands below comes up by the room, and goes sideways too.
// MAYBE nothing-else-moves desk phone low large-text
// MAYBE closes-as-it-was desk phone
export const OnePartAndSomethingMovesSideways = () => (
  <Page>
    <OneOfThree below={{ left: 12 }} />
  </Page>
);
// Two parts stay open together, and closing the one folds the other: that one was not folded by the opening.
// MAYBE closes-as-it-was desk phone
export const ClosingOneFoldsAnother = () => (
  <Page>
    <OneOfThree closing />
  </Page>
);
// A high column beside it keeps the group as high as it was. Its parts come up all the same.
// RIGHT
export const OnePartBesideAHighColumn = () => (
  <Page>
    <div style={{ display: "flex", gap: 16 }}>
      <div style={{ width: 80, height: 500, background: "#eee" }} />
      <div>
        <OneAtATime />
      </div>
    </div>
    <Below />
  </Page>
);
function Tipped() {
  const [open, set] = React.useState("Tides");
  const [tip, setTip] = React.useState("");
  return ["Tides", "Charges"].map((name) => (
    <div key={name} style={{ position: "relative" }}>
      <Big aria-expanded={open === name} style={{ width: 160 }} onFocus={() => setTip(name)} onClick={() => set(open === name ? "" : name)}>{name}</Big>
      {tip === name && <span role="tooltip" style={{ position: "absolute", left: 164, top: 0 }}>{`Read ${name}`}</span>}
      {open === name && <p>{`About ${name}`}</p>}
    </div>
  ));
}
// The pressed button shows its tooltip, as it has the focus. That is no panel that it opens.
// RIGHT
export const APartWhoseButtonHasATooltip = () => (
  <Page>
    <Tipped />
  </Page>
);
function Marked() {
  const [open, set] = React.useState("Tides");
  return ["Tides", "Charges"].map((name) => (
    <div key={name}>
      <Big aria-expanded={open === name} style={{ width: 340, position: "relative" }} onClick={() => set(open === name ? "" : name)}>
        {name}
        {open === name && <em style={{ position: "absolute", right: 8, top: 8 }}>shown</em>}
      </Big>
      {open === name && <p>{`About ${name}`}</p>}
    </div>
  ));
}
// A mark in the button that only an open one has: the part that folded is still found beside the button.
// RIGHT
export const APartWithAMarkInItsButton = () => (
  <Page>
    <Marked />
  </Page>
);
function LowerInTheOtherColumn() {
  const [open, set] = React.useState("Tides");
  return (
    <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
      <div>
        <div>
          <Big aria-expanded={open === "Tides"} onClick={() => set("Tides")}>Tides</Big>
          {open === "Tides" && <div style={{ height: 50 }}>About Tides</div>}
        </div>
        <div style={{ height: 100 }}>The harbour office</div>
      </div>
      <div style={{ paddingTop: 70 }}>
        <Big aria-expanded={open === "Charges"} onClick={() => set(open === "Charges" ? "" : "Charges")}>Charges</Big>
        {open === "Charges" && <div>About Charges</div>}
      </div>
    </div>
  );
}
// The pressed button stands lower, in another column, and does not move.
// RIGHT
export const AButtonLowerInAnotherColumn = () => (
  <Page>
    <LowerInTheOtherColumn />
  </Page>
);
function BothMayBeOpen() {
  const [open, set] = React.useState({ Tides: true, Charges: false });
  const [line, setLine] = React.useState(true);
  return (["Tides", "Charges"] as const).map((name) => (
    <div key={name}>
      <Big aria-expanded={open[name]} onClick={() => (set({ ...open, [name]: !open[name] }), setLine(false))}>{name}</Big>
      {open[name] && <p>{`About ${name}`}</p>}
      {open[name] && name === "Tides" && line && <p>High at noon</p>}
    </div>
  ));
}
// Both parts may be open. What leaves the first one is counted as anywhere else.
// MAYBE closes-as-it-was desk phone
export const SeveralPartsStayOpen = () => (
  <Page>
    <BothMayBeOpen />
  </Page>
);
function MenuFolds() {
  const [open, set] = React.useState(true);
  return (
    <>
      <Opener label="Actions" onOpen={() => set(false)}>{() => <Menu />}</Opener>
      <div>
        <Big aria-expanded={open} onClick={() => set(!open)}>Tides</Big>
        {open && <p>About Tides</p>}
      </div>
    </>
  );
}
// A menu is no part of a group: what it folded and left folded is missed.
// MAYBE closes-as-it-was desk phone
export const AMenuThatFoldsAPart = () => (
  <Page>
    <MenuFolds />
  </Page>
);
function PlainMenuFolds() {
  const [open, set] = React.useState(false);
  const [part, setPart] = React.useState(true);
  return (
    <>
      <div style={{ position: "relative" }}>
        <Big aria-expanded={open} onClick={() => (set(!open), setPart(false))}>Actions</Big>
        {open && <Menu />}
      </div>
      <div>
        <Big aria-expanded={part} onClick={() => setPart(!part)}>Tides</Big>
        {part && <p>About Tides</p>}
      </div>
    </>
  );
}
// The same from a button that says only that it is expanded, and not that it has a popup. What opens is a menu.
// MAYBE closes-as-it-was desk phone
export const AMenuWithoutAWordThatFoldsAPart = () => (
  <Page>
    <PlainMenuFolds />
  </Page>
);
// Branches of a tree, one open at a time. What a branch holds stands inside the element that says it is open.
function Branches({ notice }: { notice?: boolean }) {
  const [open, set] = React.useState("Quays");
  const [read, setRead] = React.useState(false);
  return ["Quays", "Yards"].map((name) => (
    <section key={name}>
      <ul role="tree" aria-label={`${name} of the harbour`} style={{ listStyle: "none", padding: 0, margin: 0, width: 220 }}>
        <li role="treeitem" aria-label={name} aria-expanded={open === name} aria-selected={false} tabIndex={0} onClick={() => (set(open === name ? "" : name), setRead(true))}>
          <span style={{ display: "block", minHeight: 48, background: "#ddd" }}>{name}</span>
          {open === name && <ul role="group"><li role="treeitem" aria-selected={false} aria-label={`${name} north`}>{`${name} north`}</li></ul>}
        </li>
      </ul>
      {notice && name === "Quays" && !read && <p>The harbour closes at ten</p>}
    </section>
  ));
}
// RIGHT
export const OneBranchAtATime = () => (
  <Page>
    <Branches />
  </Page>
);
// MAYBE closes-as-it-was desk phone
export const OneBranchAndANoticeBesideIt = () => (
  <Page>
    <Branches notice />
  </Page>
);
function PlainPopupFolds() {
  const [part, setPart] = React.useState(true);
  return (
    <>
      <Opener label="Actions" wrap={{ marginBottom: 100 }} onOpen={() => setPart(false)}>{() => <div style={PANEL}>Rename or archive</div>}</Opener>
      <div>
        <Big aria-expanded={part} onClick={() => setPart(!part)}>Tides</Big>
        {part && <p>About Tides</p>}
      </div>
    </>
  );
}
// A button that says it has a popup is in no group, also where what opens has no role to tell it by.
// MAYBE closes-as-it-was desk phone
export const APopupWithoutARoleThatFoldsAPart = () => (
  <Page>
    <PlainPopupFolds />
  </Page>
);
function ComesBackShort() {
  const [open, set] = React.useState("Tides");
  const [line, setLine] = React.useState(true);
  return (
    <>
      <div>
        <Big aria-expanded={open === "Tides"} onClick={() => set("Tides")}>Tides</Big>
        {open === "Tides" && <p>About Tides</p>}
        {open === "Tides" && line && <p>High at noon</p>}
      </div>
      <div>
        <Big aria-expanded={open === "Charges"} onClick={() => (set(open === "Charges" ? "Tides" : "Charges"), setLine(false))}>Charges</Big>
        {open === "Charges" && <p>About Charges</p>}
      </div>
    </>
  );
}
// The first part opens again when the second is closed, so it did not stay folded: what it lost is missed.
// MAYBE closes-as-it-was desk phone
export const APartThatComesBackShort = () => (
  <Page>
    <ComesBackShort />
  </Page>
);
function Shifts({ by }: { by: React.CSSProperties }) {
  const [open, set] = React.useState(false);
  return (
    <>
      <Unfold label="Details" onChange={set}><p>Depth 3 metres</p></Unfold>
      <p style={{ position: "relative", ...(open && by) }}>Berth 4</p>
    </>
  );
}
// The same in a dialog, which lies over the page itself: what folds in it still makes the rest move up.
// RIGHT
export const OnePartAtATimeInADialog = () => (
  <Page>
    <Opener label="Settings" popup="dialog">
      {({ close }) => (
        <div role="dialog" aria-label="Settings" style={{ position: "fixed", zIndex: 5, inset: "8px 8px auto", background: "#eee" }}>
          <OneAtATime />
          <Big onClick={close}>Done</Big>
        </div>
      )}
    </Opener>
  </Page>
);
function HidesTheBanner() {
  const [open, set] = React.useState(false);
  return (
    <>
      {!open && <p style={{ margin: 0 }}>The harbour closes at ten</p>}
      <div style={{ position: "relative" }}>
        <Big aria-expanded={open} onClick={() => set(!open)}>Filters</Big>
        {open && <div style={PANEL}><p>Depth 3 metres</p></div>}
      </div>
    </>
  );
}
// The button says only that something expands. The panel lies over the page, so nothing has to give way, and all moves up.
// MAYBE nothing-else-moves desk phone low large-text
export const PanelOverThePageAndABannerGone = () => (
  <Page>
    <HidesTheBanner />
    <div style={{ height: 120, flex: "none" }} />
    <Below />
  </Page>
);
function CountInTheButton() {
  const [open, set] = React.useState(false);
  return (
    <>
      <div style={{ display: "flex", gap: 16, height: 80 }}>
        <Big aria-expanded={open} style={{ width: 140, height: 48 }} onClick={() => set(!open)}>
          Details {!open && <b>3</b>}
        </Big>
        <p style={{ margin: 0, paddingTop: open ? 56 : 48 }}>Berth 4</p>
      </div>
      {open && <p>Depth 3 metres</p>}
    </>
  );
}
// The count in the button goes when it opens. That makes no room: what stands beside it has no reason to move down.
// MAYBE nothing-else-moves desk phone low large-text
export const ACountLeavesTheButton = () => (
  <Page>
    <CountInTheButton />
  </Page>
);
const intoView = (part: HTMLElement | null) => part?.scrollIntoView({ block: "nearest" });
// What unfolds at the foot of the window is brought into view. A mark placed in it does not make it a part over the page.
// Closed again, the page is shorter and stands elsewhere: only that is said.
// MAYBE closes-as-it-was desk phone
export const BroughtIntoViewWithAMark = () => (
  <Page>
    <div style={{ height: "calc(100vh - 90px)", flex: "none" }}>Rows</div>
    <Unfold label="Details">
      <div ref={intoView} style={{ position: "relative", width: 340, height: 150 }}>
        Depth
        <div style={{ position: "absolute", right: 0, bottom: 0 }}>New</div>
      </div>
    </Unfold>
  </Page>
);
function BannerAndAMenuInThePage() {
  const [open, set] = React.useState(false);
  return (
    <>
      {!open && <p style={{ margin: 0 }}>The harbour closes at ten</p>}
      <Opener label="Actions" onOpen={() => set(true)} onClose={() => set(false)}>{() => <Menu style={{ position: "static" }} />}</Opener>
    </>
  );
}
// The button says it has a popup, so what opens has no reason to take anything away: the banner goes, and what is below moves.
// MAYBE nothing-else-moves desk phone low large-text
export const APopupAndABannerGone = () => (
  <Page>
    <BannerAndAMenuInThePage />
    <Below />
  </Page>
);
// The page scrolls behind the dialog, and nothing that was in view is anywhere else: only after closing is that seen.
// MAYBE closes-as-it-was desk phone
export const ScrollsWhereNothingShows = () => (
  <Page>
    <Opener label="Settings" popup="dialog" wrap={{ position: "static" }} button={{ style: { position: "fixed", top: 16, left: 16 } }} onOpen={() => window.scrollTo(0, 300)}>
      {({ close }) => <InTheMiddle close={close} />}
    </Opener>
    <div style={{ height: 1300, flex: "none" }} />
    <p style={{ margin: 0, alignSelf: "flex-end" }}>More rows</p>
    <div style={{ height: 900, flex: "none" }} />
  </Page>
);
// It makes room for what unfolds above it, and goes to the side as well.
// MAYBE nothing-else-moves desk phone low large-text
export const MovesToTheSideBelow = () => (
  <Page>
    <Shifts by={{ left: 12 }} />
  </Page>
);
// Three pixels are seen too.
// MAYBE nothing-else-moves desk phone low large-text
export const MovesByThree = () => (
  <Page>
    <Shifts by={{ left: 3 }} />
  </Page>
);

// ---------------------------------------------------------------- 12. In `closed again` all is as at rest.

// The focus comes back and the button's tooltip with it.
function WithTooltip() {
  const [focus, set] = React.useState(false);
  return (
    <Opener label="Help" popup="dialog" button={{ onFocus: () => set(true), onBlur: () => set(false), "aria-describedby": focus ? "tip" : undefined }}>
      {({ close }) => (
        <div role="dialog" aria-label="Help" style={{ position: "fixed", inset: 0, margin: "auto", width: 200, height: 100, background: "#eee" }}>
          <Big autoFocus onClick={close}>Close</Big>
        </div>
      )}
    </Opener>
  );
}
function TooltipWithTheFocus() {
  const [shown, set] = React.useState(false);
  return (
    <div style={{ position: "relative" }} onFocus={() => set(true)} onBlur={() => set(false)}>
      <WithTooltip />
      {shown && <div role="tooltip" style={{ ...PANEL, width: 120 }}>Ask the harbour</div>}
    </div>
  );
}
// RIGHT
export const TooltipBackWithTheFocus = () => (
  <Page>
    <TooltipWithTheFocus />
  </Page>
);
// A message that stays for a while after Escape: it leaves by itself.
function Saves() {
  const [saved, set] = React.useState(false);
  return (
    <>
      <Opener label="Save" popup="menu" onOpen={() => set(true)}>{() => <Menu items={["Save all"]} />}</Opener>
      <div role="status" style={{ position: "fixed", right: 8, bottom: 8, background: "#eee" }}>{saved ? "Saved" : ""}</div>
    </>
  );
}
// RIGHT
export const MessageThatStays = () => (
  <Page>
    <Saves />
  </Page>
);
// The library's toast, which the table calls a message: it stays where it is after Escape.
function Copies() {
  const [shown, set] = React.useState(false);
  return (
    <ToastProvider>
      <Big data-sample-trigger="click" onClick={() => set(true)}>Copy the link</Big>
      <Toast duration={Infinity} open={shown} onOpenChange={set} onEscapeKeyDown={(e) => e.preventDefault()}>
        <ToastTitle>Link copied</ToastTitle>
      </Toast>
      <ToastViewport label="Messages" />
    </ToastProvider>
  );
}
// RIGHT
export const ToastThatStays = () => (
  <Page>
    <Copies />
  </Page>
);
function Leaves({ children }: { children: (left: boolean) => React.ReactNode }) {
  const [left, set] = React.useState(false);
  return (
    <>
      <Opener label="Actions" onClose={() => set(true)}>{() => <Menu />}</Opener>
      {children(left)}
    </>
  );
}
// The focus is back on the button, and what describes it shows: that is no thing left over.
function HintBesideIt() {
  const [hint, set] = React.useState(false);
  return (
    <div style={{ position: "relative" }}>
      <Opener label="Actions" button={{ "aria-describedby": "hint", onFocus: () => set(true) }}>{() => <Menu />}</Opener>
      {hint && <p id="hint" style={{ position: "absolute", left: 140, top: 0, margin: 0 }}>Also by a long press</p>}
    </div>
  );
}
// RIGHT
export const WhatDescribesTheOpenerShows = () => (
  <Page>
    <HintBesideIt />
  </Page>
);
// A timer says something else after closing, with a line that it did not have.
// RIGHT
export const ATimerWithAnotherLineAfter = () => (
  <Page>
    <Leaves>
      {(left) => (
        <div role="timer" aria-label="Tide">
          <p>Until high water</p>
          {left && <p>Less than an hour</p>}
        </div>
      )}
    </Leaves>
  </Page>
);
// MAYBE closes-as-it-was desk phone
export const SomethingIsLeft = () => (
  <Page>
    <Leaves>{(left) => left && <p>Nothing was chosen</p>}</Leaves>
  </Page>
);
// MAYBE closes-as-it-was desk phone
export const SomethingStandsElsewhere = () => (
  <Page>
    <Leaves>{(left) => <p style={{ marginLeft: left ? 12 : 0 }}>Twelve berths are free</p>}</Leaves>
  </Page>
);
// MAYBE closes-as-it-was desk phone
export const SomethingIsGone = () => (
  <Page>
    <Leaves>{(left) => !left && <Below />}</Leaves>
  </Page>
);
// MAYBE closes-as-it-was desk phone
export const DoesNotClose = () => (
  <Page>
    <Opener label="Actions" stays>{() => <Menu />}</Opener>
  </Page>
);
// MAYBE closes-as-it-was desk phone
export const ThePageJumpsOnClose = () => (
  <Page>
    <Opener label="Actions" onClose={() => window.scrollTo(0, 200)}>{() => <Menu />}</Opener>
    <div style={{ height: 1500, flex: "none" }}>Rows</div>
  </Page>
);

function LeavesTheShade() {
  const [shade, set] = React.useState(false);
  return (
    <>
      <Opener label="Settings" popup="dialog" onOpen={() => set(true)}>{({ close }) => <InTheMiddle close={close} />}</Opener>
      {shade && <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 4 }} />}
    </>
  );
}
// The dialog is gone and its shade is not.
// MAYBE closes-as-it-was desk phone
export const TheShadeStays = () => (
  <Page>
    <LeavesTheShade />
  </Page>
);
const LoadsInside = () => (
  <div role="menu" aria-label="Boats" style={PANEL}>
    <p aria-busy="true">Loading</p>
    <Big role="menuitem">Alba</Big>
  </div>
);
function LeavesIn({ children }: { children: (at: "open" | "shut") => React.ReactNode }) {
  const [at, set] = React.useState<"never" | "open" | "shut">("never");
  return (
    <>
      <Opener label="Settings" popup="dialog" onOpen={() => set("open")} onClose={() => set("shut")}>{({ close }) => <InTheMiddle close={close} />}</Opener>
      {at !== "never" && children(at)}
    </>
  );
}
// A shade in plain black, seen through because it is half clear itself.
// MAYBE closes-as-it-was desk phone
export const ABlackShadeStays = () => (
  <Page>
    <LeavesIn>{() => <div style={{ position: "fixed", inset: 0, background: "#000", opacity: 0.4, zIndex: 4 }} />}</LeavesIn>
  </Page>
);
// An empty drawer that is shut waits beside the window.
// RIGHT
export const AnEmptyDrawerParked = () => (
  <Page>
    <LeavesIn>{(at) => <div style={{ position: "fixed", top: 0, bottom: 0, left: at === "open" ? 0 : -80, width: 80, background: "#ccc" }} />}</LeavesIn>
  </Page>
);
function LitWithTheFocus() {
  const [lit, set] = React.useState(false);
  const mark = lit && <span style={{ position: "absolute", inset: 0, background: "rgba(0,0,200,.2)" }} />;
  return (
    <Opener label={<>Settings{mark}</>} popup="dialog" button={{ onFocus: () => set(true) }}>
      {({ close }) => <InTheMiddle close={close} />}
    </Opener>
  );
}
// The button is painted over while it has the focus, and the focus is back on it.
// RIGHT
export const TheButtonIsLitWithTheFocus = () => (
  <Page>
    <LitWithTheFocus />
  </Page>
);
// A list in the panel is still loading and says so. The panel itself says nothing, and it does not close.
// MAYBE closes-as-it-was desk phone
export const StaysWithABusyListInside = () => (
  <Page>
    <Opener label="Boats" stays>{() => <LoadsInside />}</Opener>
  </Page>
);
// It closes, and something else is not where it was.
// MAYBE closes-as-it-was desk phone
export const MovesBesideABusyList = () => (
  <Page>
    <MovesAfter />
  </Page>
);
function MovesAfter() {
  const [left, set] = React.useState(false);
  return (
    <>
      <Opener label="Boats" onClose={() => set(true)}>{() => <LoadsInside />}</Opener>
      <p style={{ marginLeft: left ? 24 : 0 }}>Twelve berths are free</p>
    </>
  );
}
// A dialog that says that it is busy stays on purpose, and its shade with it.
// RIGHT
export const ABusyDialogStays = () => (
  <Page>
    <Opener label="Delete" popup="dialog" stays>
      {({ close }) => (
        <>
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 4 }} />
          <InTheMiddle close={close} aria-busy="true" />
        </>
      )}
    </Opener>
  </Page>
);
// MAYBE closes-as-it-was desk phone
export const SomethingHasAnotherSize = () => (
  <Page>
    <Leaves>{(left) => <Big style={{ width: left ? 160 : 120, textAlign: "left" }}>Print</Big>}</Leaves>
  </Page>
);

// ---------------------------------------------------------------- 13. A thing to press is reached at both widths.

// The link of a phone has its first letter drawn beside it, which a screen reader does not read.
// RIGHT
export const ALetterBesideTheWords = () => (
  <Page>
    <a className="desk-only" href="#tide" style={{ display: "block", minHeight: 48 }}>Tide table</a>
    <a className="phone-only" href="#tide" style={{ display: "block", minHeight: 48 }}>
      <span aria-hidden="true">T</span>Tide table
    </a>
  </Page>
);
// The menu of a desk holds what a phone has in a drawer of another button.
// RIGHT
export const MenuOnOneDrawerOnTheOther = () => (
  <Page>
    <Opener label="More" wrap={{}} button={{ className: "desk-only" }}>{() => <Menu items={["Pilots", "Divers"]} />}</Opener>
    <Opener label="Open the navigation" popup="dialog" wrap={{}} button={{ className: "phone-only" }}>
      {({ close }) => (
        <div role="dialog" aria-label="Navigation" style={{ ...PANEL, position: "fixed", top: 0, bottom: 0 }}>
          <Big>Pilots</Big>
          <Big>Divers</Big>
          <Big onClick={close}>Shut</Big>
        </div>
      )}
    </Opener>
  </Page>
);

// On a phone the button is behind a menu.
// RIGHT
export const BehindAMenuOnAPhone = () => (
  <Page>
    <Big className="desk-only">Export</Big>
    <Big className="desk-only">Print</Big>
    <Opener label="More actions" wrap={{}} button={{ className: "phone-only" }}>{() => <Menu items={["Export", "Print"]} />}</Opener>
  </Page>
);
// On a phone the tabs are a list to choose from.
// RIGHT
export const TabsBecomeASelect = () => (
  <Page>
    <div className="desk-only" style={{ display: "flex", gap: 8 }}>
      <Big>Tides</Big>
      <Big>Charges</Big>
    </div>
    <select className="phone-only" aria-label="Page" style={{ minHeight: 48 }}>
      <option>Tides</option>
      <option>Charges</option>
    </select>
  </Page>
);
// A button that folds what is shown: only a desk has something to fold.
function Folds() {
  const [folded, set] = React.useState(false);
  return (
    <div className="desk-only">
      <Big aria-expanded={!folded} onClick={() => set(!folded)}>Fold the list</Big>
      {!folded && <p>North quay</p>}
    </div>
  );
}
// RIGHT
export const FoldsOnADesk = () => (
  <Page>
    <Folds />
  </Page>
);
// MAYBE reached-at-both-widths phone
export const GoneOnAPhone = () => (
  <Page>
    <Big>Save</Big>
    <Big className="desk-only">Export</Big>
  </Page>
);
// MAYBE reached-at-both-widths desk
export const OnlyOnAPhone = () => (
  <Page>
    <Big>Save</Big>
    <Big className="phone-only">Call the harbour</Big>
  </Page>
);
// Moved past the edge of a phone, where nothing brings it back.
// MAYBE reached-at-both-widths phone
export const ShutAwayOnAPhone = () => (
  <Page>
    <style>{"@media (max-width: 639px) { .shut { position: fixed; left: -300px; top: 200px } }"}</style>
    <Big>Save</Big>
    <Big className="shut">Export</Big>
  </Page>
);

// The whole menu is missing with its button: that is one thing to say, not one for each thing in it.
// MAYBE reached-at-both-widths phone
export const AMenuThatAPhoneLacks = () => (
  <Page>
    <Big>Save</Big>
    <Opener label="More" wrap={{}} button={{ className: "desk-only" }}>{() => <Menu items={["Rename", "Delete"]} />}</Opener>
  </Page>
);
// A phone's menu holds three things. A desk shows two of them, and has the third nowhere.
// MAYBE reached-at-both-widths desk
export const OneThingOnlyInThePhonesMenu = () => (
  <Page>
    <Big className="desk-only">Edit</Big>
    <Big className="desk-only">Share</Big>
    <Opener label="More" wrap={{}} button={{ className: "phone-only" }}>{() => <Menu items={["Edit", "Share", "Delete"]} />}</Opener>
  </Page>
);
// The same button at both widths, and a phone's menu holds one thing less.
// MAYBE reached-at-both-widths phone
export const TheSameMenuWithOneLess = () => (
  <Page>
    <Opener label="Actions">
      {() => (
        <div role="menu" aria-label="Actions" style={PANEL}>
          <Big role="menuitem">Rename</Big>
          <Big role="menuitem" className="desk-only">Delete</Big>
        </div>
      )}
    </Opener>
  </Page>
);
// Two menus of which one half is the same: neither is the other's.
// MAYBE reached-at-both-widths desk phone
export const HalfOfAMenu = () => (
  <Page>
    <Opener label="Tools" wrap={{}} button={{ className: "desk-only" }}>{() => <Menu items={["Pilots", "Divers"]} />}</Opener>
    <Opener label="Services" wrap={{}} button={{ className: "phone-only" }}>{() => <Menu items={["Pilots", "Weather"]} />}</Opener>
  </Page>
);
function PartsByWidth() {
  const [part, set] = React.useState("Tides");
  return (
    <>
      <div className="desk-only" role="tablist" aria-label="Berth">
        {["Tides", "Charges"].map((name) => <Big key={name} role="tab" aria-selected={part === name} onClick={() => set(name)}>{name}</Big>)}
      </div>
      <select className="phone-only" aria-label="Berth" value={part} onChange={(e) => set(e.target.value)} style={{ minHeight: 48 }}>
        <option>Tides</option>
        <option>Charges</option>
      </select>
      {part === "Tides" ? <p>High at noon</p> : <a href="#bill" style={{ display: "block", padding: 16 }}>The last bill</a>}
    </>
  );
}
// Tabs on a desk are a list to choose from on a phone. The walk does not choose, so it does not know what a choice brings.
// RIGHT
export const TabsThatAreAListOnAPhone = () => (
  <Page>
    <PartsByWidth />
  </Page>
);
// On a phone the card cuts the last button away, and nothing scrolls there.
// MAYBE easy-to-press phone
// MAYBE reached-at-both-widths phone
export const CutAwayOnAPhone = () => (
  <Page>
    <style>{"@media (max-width: 639px) { .card { width: 240px } }"}</style>
    <div className="card" style={{ overflow: "hidden" }}>
      <div style={{ display: "flex", gap: 8, width: 400 }}>
        <Big style={{ flex: "none", width: 120 }}>Edit</Big>
        <Big style={{ flex: "none", width: 120 }}>Share</Big>
        <Big style={{ flex: "none", width: 120 }}>Delete</Big>
      </div>
    </div>
  </Page>
);
// On a phone it stands above the top of the page.
// MAYBE reached-at-both-widths phone
export const AboveThePageOnAPhone = () => (
  <Page>
    <style>{"@media (max-width: 639px) { .up { position: fixed; left: 16px; top: -300px } }"}</style>
    <Big>Save</Big>
    <Big className="up">Export</Big>
  </Page>
);
// There, and it cannot be pressed.
// MAYBE reached-at-both-widths phone
export const DisabledOnAPhone = () => (
  <Page>
    <Big className="desk-only">Export</Big>
    <Big className="phone-only" disabled>Export</Big>
  </Page>
);

// What the table of facts says a component leaves out at one width. `Pagination` has no numbers on a phone.
const Numbers = () => <Pagination page={2} pageCount={5} total={50} pageSize={10} onPageChange={() => {}} />;
// The same buttons the other way round: the numbers on a phone, and none on a desk.
const NUMBERS_ON_A_PHONE =
  "@media (max-width: 639px) { .turned nav > div { flex-wrap: wrap } .turned ul { display: flex !important; flex-wrap: wrap; gap: 8px } .turned p { display: none !important } } @media (min-width: 640px) { .turned ul { display: none !important } }";
// RIGHT
export const PageNumbersThatAPhoneLeavesOut = () => (
  <Page style={{ alignItems: "stretch" }}>
    <Numbers />
  </Page>
);
// MAYBE reached-at-both-widths desk
// MAYBE easy-to-press phone
export const PageNumbersThatADeskLacks = () => (
  <Page style={{ alignItems: "stretch" }}>
    <style>{NUMBERS_ON_A_PHONE}</style>
    <div className="turned">
      <Numbers />
    </div>
  </Page>
);
// MAYBE reached-at-both-widths phone
export const SomethingElseGoneBesideTheNumbers = () => (
  <Page style={{ alignItems: "stretch" }}>
    <Numbers />
    <Big className="desk-only">Export</Big>
  </Page>
);
// Another part of the same component is not the numbers.
// MAYBE reached-at-both-widths phone
export const PreviousGoneFromThePages = () => (
  <Page style={{ alignItems: "stretch" }}>
    <style>{"@media (max-width: 639px) { .no-previous nav > div > button:first-child { display: none } }"}</style>
    <div className="no-previous">
      <Numbers />
    </div>
  </Page>
);
// The app stands the pages in a list item of its own. "Next" is in no `li` of the component.
// MAYBE reached-at-both-widths phone
export const NextGoneFromPagesInAList = () => (
  <Page style={{ alignItems: "stretch" }}>
    <style>{"@media (max-width: 639px) { .no-next nav > div > button:last-child { display: none } }"}</style>
    <ul className="no-next" style={{ listStyle: "none", padding: 0 }}>
      <li>
        <Numbers />
      </li>
    </ul>
  </Page>
);
// A list of pages that the app wrote itself has no fact to stand behind.
// MAYBE reached-at-both-widths phone
export const PageNumbersOfTheAppsOwn = () => (
  <Page>
    <nav aria-label="Pages">
      <ul className="desk-only" style={{ display: "flex", gap: 8, listStyle: "none", padding: 0 }}>
        <li><Big aria-label="Page 2">2</Big></li>
      </ul>
    </nav>
  </Page>
);
// A frame as an app writes it. `extra` stands directly in the bar.
function Frame({ extra, style, shell }: { extra?: React.ReactNode; style?: string; shell?: Partial<React.ComponentProps<typeof Shell>> }) {
  return (
    <div data-sample-ready>
      <style>{PHONE + (style ?? "")}</style>
      <TooltipProvider>
        <Shell {...shell}>
          <ShellBar>{extra}</ShellBar>
          <ShellNav label="Harbour">
            <ShellBrand name="Harbour" />
            <ShellNavItem href="#berths" current>Berths</ShellNavItem>
          </ShellNav>
          <ShellMain>
            <p>North quay</p>
          </ShellMain>
        </Shell>
      </TooltipProvider>
    </div>
  );
}
// The fold button is the desk's: a phone has its navigation in a drawer.
// RIGHT
export const AFoldButtonThatAPhoneLeavesOut = () => <Frame />;
// The same in an app with its own words, and more of them than a name keeps.
// RIGHT
export const AFoldButtonWithOtherWords = () => <Frame shell={{ foldNavLabel: "Die Navigation am Rand des Hafens einklappen", openNavLabel: "Navigation ausklappen" }} />;
// With the navigation on top the shell has no fold button. This one is the app's own, directly in the bar.
// MAYBE reached-at-both-widths phone
export const AFoldButtonUnderANavigationOnTop = () => <Frame shell={{ nav: "top" }} extra={<Big className="desk-only">Fold the navigation</Big>} />;
// The same with a tooltip on it, which stands where the fold button stands in a shell with a navigation at the side.
// MAYBE reached-at-both-widths phone
export const AnAppsButtonWithATooltipOnTop = () => (
  <Frame
    shell={{ nav: "top" }}
    extra={
      <Tooltip>
        <TooltipTrigger asChild>
          <Big className="desk-only" aria-label="Help">?</Big>
        </TooltipTrigger>
        <TooltipContent>Help</TooltipContent>
      </Tooltip>
    }
  />
);
// Folded at first, with other words.
// RIGHT
export const AFoldedNavigationWithOtherWords = () => <Frame shell={{ defaultNavFolded: true, foldNavLabel: "Einklappen", openNavLabel: "Ausklappen" }} />;
// The fold button is gone from the desk and stands on the phone.
const FOLD = "[data-8gn1-shell-bar] > [aria-label='Fold the navigation']";
// MAYBE reached-at-both-widths desk
// FAULT hidden-is-gone phone large-text
export const AFoldButtonThatADeskLacks = () => (
  <Frame style={`@media (min-width: 640px) { ${FOLD} { display: none !important } } @media (max-width: 639px) { ${FOLD} { display: inline-flex !important } }`} />
);
// MAYBE reached-at-both-widths phone
export const SomethingElseGoneBesideTheFoldButton = () => <Frame extra={<Big className="desk-only">Export</Big>} />;
// The app's own button with the same words, in a wrapper of its own in the bar: it is not the bar's part.
// MAYBE reached-at-both-widths phone
// MAYBE told-apart desk
export const AFoldButtonOfTheAppsOwn = () => (
  <Frame
    extra={
      <div>
        <Big className="desk-only">Fold the navigation</Big>
      </div>
    }
  />
);
// The same words in the app's own page.
// MAYBE reached-at-both-widths phone
export const AFoldButtonInThePage = () => (
  <Page>
    <Big className="desk-only">Fold the navigation</Big>
  </Page>
);

// ---------------------------------------------------------------- 14. A part that scrolls does not jump when the page does.

function Rows({ onPage }: { onPage?: (list: HTMLDivElement) => void }) {
  const at = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!onPage) return;
    const hear = (e: Event) => e.target === document && window.scrollY > 0 && onPage(at.current!);
    window.addEventListener("scroll", hear);
    return () => window.removeEventListener("scroll", hear);
  }, [onPage]);
  return (
    <>
      <div ref={at} tabIndex={0} aria-label="Boats" role="group" style={{ height: 160, width: 220, overflow: "auto", flex: "none" }}>
        {Array.from({ length: 30 }, (_, i) => <p key={i}>Boat {i + 1}</p>)}
      </div>
      <div style={{ height: 1400, flex: "none" }}>The map</div>
    </>
  );
}
// RIGHT
export const PartStaysWhereItWas = () => (
  <Page>
    <Rows />
  </Page>
);
const toTheTop = (list: HTMLDivElement) => (list.scrollTop = 0);
// MAYBE parts-stay-put desk phone
export const PartJumpsBack = () => (
  <Page>
    <Rows onPage={toTheTop} />
  </Page>
);
const toTheEnd = (list: HTMLDivElement) => (list.scrollTop = list.scrollHeight);
// It has not grown, and it stands at its end all the same.
// MAYBE parts-stay-put desk phone
export const PartJumpsToItsEnd = () => (
  <Page>
    <Rows onPage={toTheEnd} />
  </Page>
);
const grows = (list: HTMLDivElement) => (list.style.height = "600px");
// The part grows when the page is scrolled: there is less left to scroll in it, and it stands at its end.
// RIGHT
export const PartGrows = () => (
  <Page>
    <Rows onPage={grows} />
  </Page>
);

// ---------------------------------------------------------------- 1. What changes for ever says so.

function useCount(every: number) {
  const [n, set] = React.useState(0);
  React.useEffect(() => {
    const beat = setInterval(() => set((v) => v + 1), every);
    return () => clearInterval(beat);
  }, [every]);
  return n;
}
// A clock, a log that grows and a progress bar that never ends say what they are.
function SaysWhatChanges() {
  const n = useCount(70);
  return (
    <>
      <div role="timer" aria-label="Since the tide turned">{n} s</div>
      <div role="progressbar" aria-label="Loading charts" style={{ width: 200, height: 8, background: "#eee" }}>
        <div style={{ width: (n % 10) * 20, height: 8, background: "gray" }} />
      </div>
      <progress aria-label="Loading tides" value={n % 10} max={10} />
      <div role="log" aria-label="Radio">
        {Array.from({ length: n % 5 }, (_, i) => <p key={i}>Message {i}</p>)}
      </div>
    </>
  );
}
// RIGHT
export const ChangesForEverAndSaysSo = () => (
  <Page>
    <p>The harbour</p>
    <SaysWhatChanges />
  </Page>
);
// The same beside a count that says nothing of itself: that one is named.
function SaysNothing() {
  const n = useCount(400);
  return <p>Boats waiting: {n}</p>;
}
// FAULT comes-to-rest desk phone low large-text
export const OneOfThemSaysNothing = () => (
  <Page>
    <div role="timer" aria-label="Clock">12:00</div>
    <SaysNothing />
  </Page>
);
