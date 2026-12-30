// Pages for the promises that hold in one frame, 1 to 8 (src/promises.rs): for each promise pages that break it, and right
// pages that come close. `drawn/draw.mjs` walks them as samples. The lines above a page say everything that must be reported
// about it, through any camera and in any of its frames: FAULT for certain, MAYBE for "may be", then the promise, then the
// cameras. RIGHT: nothing at all.
import * as React from "react";

function Page({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div data-sample-ready style={{ padding: 16, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 16, ...style }}>
      {children}
    </div>
  );
}
/** A button that keeps every promise by itself: large enough for a finger, and painted. */
function Big({ style, ...props }: React.ComponentProps<"button">) {
  return <button style={{ minHeight: 48, minWidth: 48, padding: "0 16px", background: "#ddd", ...style }} {...props} />;
}
/** Runs `tick` every `every` milliseconds, `times` times or for ever. */
function useTicks(every: number, times = Infinity) {
  const [n, set] = React.useState(0);
  React.useEffect(() => {
    if (n >= times) return;
    const later = setTimeout(() => set(n + 1), every);
    return () => clearTimeout(later);
  }, [n, every, times]);
  return n;
}
/** How many of these moments, in milliseconds after the page was loaded, have passed. */
function useMoments(...moments: number[]) {
  const [n, set] = React.useState(0);
  React.useEffect(() => {
    const later = moments.map((at) => setTimeout(() => set((v) => v + 1), at));
    return () => later.forEach(clearTimeout);
  }, []);
  return n;
}
const PICTURE = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'><rect width='40' height='40' fill='gray'/></svg>";
const Icon = (props: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 16 16" width={16} height={16} aria-hidden="true" {...props}><circle cx="8" cy="8" r="6" /></svg>;

// ---------------------------------------------------------------- 1. The page comes to rest.

// Every half second: two readings a tenth of a second apart see nothing.
// FAULT comes-to-rest desk phone low
export function BlinksSlowly() {
  const n = useTicks(500);
  return <Page><p style={{ opacity: n % 2 ? 1 : 0.4 }}>New message</p></Page>;
}
// A clock that runs for ever.
// FAULT comes-to-rest desk phone low
export function CountsTheSeconds() {
  const n = useTicks(1000);
  return <Page><p>Waiting for {n} s</p></Page>;
}
// Nothing that can be seen changes: something that nobody looks at is written again with another value.
// FAULT comes-to-rest desk phone low
export function WritesBehindTheBack() {
  const n = useTicks(400);
  return <Page><p data-sample-beat={n}>Still to the eye</p></Page>;
}
// So fast that no two readings are ever equal.
// FAULT comes-to-rest desk phone low
export function NeverStill() {
  const n = useTicks(70);
  return <Page><div style={{ height: 20, width: 100 + (n % 7) * 10, background: "gray" }} /></Page>;
}
// A page that never stands still, with something too wide on it: where things stand is not certain yet.
// FAULT comes-to-rest desk phone low
// MAYBE inside-the-window phone
export function WideAndNeverStill() {
  const n = useTicks(70);
  return <Page><div style={{ height: 20, width: 600 + (n % 7), flex: "none", background: "gray" }}>Arrivals</div></Page>;
}
// Twice, the second time in the last second: not proof that it goes on.
// MAYBE comes-to-rest desk phone low
export function SometimesAgain() {
  const n = useMoments(1600, 3500);
  return <Page><p>Tip number {n}</p></Page>;
}
// A message that goes away by itself, late: one change and then quiet.
// RIGHT
export function GoesAwayOnce() {
  const n = useTicks(3500, 1);
  return <Page>{n === 0 && <p>Saved</p>}<p>Berths</p></Page>;
}
// The long look starts 1.1 s after the page is loaded, so its last second starts 3.1 s after. A second change just before
// that second is a page that has come to rest.
// RIGHT
export function TwiceAndQuietInTime() {
  const n = useMoments(1600, 3100);
  return <Page><p>Berth {n}</p></Page>;
}
// The same, a tenth of a second later: the second change is in the last second.
// MAYBE comes-to-rest desk phone low
export function TwiceAndOnceMoreAtTheEdge() {
  const n = useMoments(1600, 3101);
  return <Page><p>Berth {n}</p></Page>;
}
// It counts for a while after it has loaded, and then stands.
// RIGHT
export function CountsAndStops() {
  const n = useTicks(200, 9);
  return <Page><p>Loaded {n} of 9</p></Page>;
}
// A beat that writes what is there already.
// RIGHT
export function WritesTheSame() {
  const at = React.useRef<HTMLParagraphElement>(null);
  React.useEffect(() => {
    const beat = setInterval(() => at.current?.setAttribute("title", "Berths"), 300);
    return () => clearInterval(beat);
  }, []);
  return <Page><p ref={at} title="Berths">Berths</p></Page>;
}

// ---------------------------------------------------------------- 2. Nothing reaches outside the window.

// FAULT inside-the-window phone
export const WiderThanAPhone = () => <Page><div style={{ width: 600, flex: "none", background: "#eee" }}>Arrivals of the week</div></Page>;
// Nothing of it can be seen, and the page scrolls sideways all the same.
// FAULT inside-the-window phone
export const UnseenAndWide = () => <Page><p>Arrivals</p><div style={{ width: 700, height: 20, visibility: "hidden", flex: "none" }}>Draft</div></Page>;
// Pushed past the left edge, where no scrolling goes.
// FAULT inside-the-window desk phone low
export const PushedLeft = () => <Page><p style={{ position: "relative", left: -40 }}>Arrivals of the week</p></Page>;
// A note that stands still in the window, half beyond its right edge.
// FAULT inside-the-window desk phone low
export const NoteOverTheEdge = () => <Page><p>Arrivals</p><div role="status" style={{ position: "fixed", right: -60, top: 60, width: 200, background: "#eee" }}>The ship has arrived at berth four</div></Page>;
// A panel that stands still and is taller than a phone on its side: its button is never reached.
// FAULT inside-the-window low
export const TooTallToReach = () => (
  <Page>
    <div role="dialog" aria-label="Terms" style={{ position: "fixed", top: 20, left: 20, width: 300, background: "#eee" }}>
      <div style={{ height: 420 }}>Terms</div>
      <Big>Agree</Big>
    </div>
  </Page>
);
// The page is held still, and the rest of it is below the window.
// FAULT inside-the-window low
export const HeldStill = () => <Page><style>{"body { overflow: hidden }"}</style><div style={{ height: 500, flex: "none" }}>Rows</div><Big>Save</Big></Page>;
// Wide, in a part that scrolls sideways by itself.
// RIGHT
export const WideInAScroller = () => <Page><div style={{ overflowX: "auto", width: "100%" }}><div style={{ width: 700 }}>Arrivals of the week, berth by berth</div></div></Page>;
// A link that waits above the page until it has the focus, and a drawer that waits beside it.
// RIGHT
export const ParkedOutside = () => (
  <Page>
    <a href="#main" style={{ position: "absolute", top: -100, left: 8 }}>Skip to the content</a>
    <div style={{ position: "fixed", top: 0, right: 0, width: 200, height: "100%", translate: "100% 0", background: "#eee" }}>Filters</div>
    <p>Arrivals</p>
  </Page>
);
// A round patch of colour that runs off the edge. It holds nothing, and the page does not scroll to it.
// RIGHT
export const PatchOffTheEdge = () => <Page><div aria-hidden="true" style={{ position: "fixed", top: -40, right: -40, width: 100, height: 100, borderRadius: 50, background: "#cde" }} /><p>Arrivals</p></Page>;
// As tall as the panel above, and it scrolls within the window.
// RIGHT
export const TallAndScrolls = () => (
  <Page>
    <div role="dialog" aria-label="Terms" style={{ position: "fixed", top: 20, left: 20, width: 300, maxHeight: "calc(100% - 40px)", overflowY: "auto", background: "#eee" }}>
      <div style={{ height: 1000 }}>Terms</div>
      <Big>Agree</Big>
    </div>
  </Page>
);
// Slides that wait their turn, cut away by their frame.
// RIGHT
export const SlidesThatWait = () => <Page><div style={{ display: "flex", overflow: "hidden", width: 300 }}>{["Alba", "Brava", "Cala"].map((n) => <div key={n} style={{ flex: "none", width: 300 }}>{n}</div>)}</div></Page>;

// ---------------------------------------------------------------- 3. No text is cut, and no word stands as one letter.

// MAYBE no-text-cut desk phone low
export const EndsInDots = () => <Page><p style={{ width: 120, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>The harbour master's notes for Thursday</p></Page>;
// A box of one line, and the text takes three.
// MAYBE no-text-cut desk phone low
export const LowBox = () => <Page><div style={{ width: 120, height: 30, overflow: "hidden", lineHeight: "20px" }}>The harbour master's notes for Thursday</div></Page>;
// The second paragraph is wholly below the edge of its box.
// MAYBE no-text-cut desk phone low
export const ParagraphBelow = () => <Page><div style={{ height: 30, overflow: "hidden" }}><p>Tide at noon</p><p style={{ marginTop: 20 }}>Wind from the west</p></div></Page>;
// The last letter of a word alone on its line.
// MAYBE no-text-cut desk phone low
export const LastLetterAlone = () => <Page><p style={{ fontFamily: "monospace", width: "4.5ch", overflowWrap: "anywhere" }}>Berth</p></Page>;
// A column so narrow that the letters stand under each other.
// MAYBE no-text-cut desk phone low
export const LetterByLetter = () => <Page><p style={{ fontFamily: "monospace", width: "1ch", overflowWrap: "anywhere" }}>Crew</p></Page>;
// Cut at the side, with no dots to say so.
// MAYBE no-text-cut desk phone low
export const CutAtTheSide = () => <Page><div style={{ width: 90, overflow: "hidden", whiteSpace: "nowrap" }}>Departures and arrivals</div></Page>;
// RIGHT
export const Wraps = () => <Page><p style={{ width: 120 }}>The harbour master's notes for Thursday</p></Page>;
// What scrolls cuts nothing off.
// RIGHT
export const ScrollsToTheRest = () => <Page><div tabIndex={0} style={{ height: 40, width: 150, overflow: "auto" }}>The harbour master's notes for Thursday, with the tide and the wind</div></Page>;
// Words for a screen reader only, and a part that is shut.
// RIGHT
export const PutAway = () => (
  <Page>
    <span className="sr-only">Sorted by the day of arrival</span>
    <div aria-hidden="true" inert style={{ height: 0, overflow: "hidden" }}><p>More about the berth</p></div>
    <p>Berth four</p>
  </Page>
);
// One letter that is a word, a word broken at its hyphen, and words that stand on their side.
// RIGHT
export const OneLetterOnPurpose = () => (
  <Page>
    <p style={{ fontFamily: "monospace", width: "5ch" }}>Berth A</p>
    <p style={{ fontFamily: "monospace", width: "4ch" }}>e-mail</p>
    <p style={{ writingMode: "vertical-rl" }}>Quay</p>
  </Page>
);
// Lines set as close as the letters, in a box that only just holds them.
// RIGHT
export const TightAndWhole = () => <Page><p style={{ fontSize: 20, lineHeight: "20px", height: 20, overflow: "hidden", whiteSpace: "nowrap" }}>Quay gjpqy</p></Page>;

// ---------------------------------------------------------------- 4. Nothing lies on another.

// MAYBE nothing-on-another desk phone low
export const PulledUp = () => <Page><p>Arrivals of the week</p><Big style={{ marginTop: -36 }}>Add</Big></Page>;
// A close button placed where a long title runs.
// MAYBE nothing-on-another desk phone low
export const OnTheTitle = () => <Page><div style={{ position: "relative", width: 220 }}><h2 style={{ whiteSpace: "nowrap" }}>Arrivals of the whole week</h2><Big style={{ position: "absolute", top: -12, right: 0 }}>Close</Big></div></Page>;
// An icon in a field that keeps no room for it.
// MAYBE nothing-on-another desk phone low
export const IconOnTheWords = () => <Page><div style={{ position: "relative" }}><input aria-label="Find" defaultValue="Alba" style={{ height: 48, width: 200, border: "1px solid gray" }} /><Icon style={{ position: "absolute", left: 4, top: 16 }} /></div></Page>;
// A bar at the foot of a page that does not scroll: what is under it never comes out.
// MAYBE nothing-on-another desk phone low
export const BarOnTheLastLine = () => (
  <Page>
    <p style={{ position: "absolute", bottom: 12, left: 16, margin: 0 }}>The last line of the list</p>
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, height: 56, background: "#eee" }}>Three ships</div>
  </Page>
);
// A count on the corner of a button, and a menu that is meant to lie over the page.
// RIGHT
export const BadgeAndMenu = () => (
  <Page>
    <div style={{ position: "relative", display: "inline-block" }}>
      <Big>Messages</Big>
      <span style={{ position: "absolute", top: -6, right: -8, background: "#c33", color: "white", padding: "0 5px", fontSize: 12 }}>12</span>
    </div>
    <div style={{ position: "relative" }}>
      <p>Arrivals of the week</p>
      <div role="menu" style={{ position: "absolute", top: 4, left: 4, background: "#eee", padding: 8 }}><p role="menuitem" style={{ minWidth: 48, lineHeight: "48px", margin: 0 }}>Sort</p></div>
    </div>
  </Page>
);
// An icon in the room the field keeps for it, and the field's name resting in it until something is typed.
// RIGHT
export const InsideTheField = () => (
  <Page>
    <div style={{ position: "relative" }}>
      <input aria-label="Find" defaultValue="Alba" style={{ height: 48, width: 200, paddingLeft: 28, border: "1px solid gray" }} />
      <Icon style={{ position: "absolute", left: 6, top: 16 }} />
    </div>
    <div style={{ position: "relative" }}>
      <input id="ship" style={{ height: 48, width: 200, border: "1px solid gray" }} />
      <label htmlFor="ship" style={{ position: "absolute", left: 8, top: 12 }}>Ship</label>
    </div>
  </Page>
);
// A row of faces, and words on a picture.
// RIGHT
export const FacesAndCaption = () => (
  <Page>
    <div style={{ display: "flex", paddingLeft: 12 }}>{["Robin", "Sam", "Kim"].map((n) => <img key={n} src={PICTURE} alt={n} style={{ width: 32, height: 32, borderRadius: 16, marginLeft: -12 }} />)}</div>
    <div style={{ position: "relative" }}>
      <img src={PICTURE} alt="The quay" style={{ width: 300, height: 160 }} />
      <p style={{ position: "absolute", bottom: 8, left: 8, margin: 0 }}>The quay</p>
    </div>
  </Page>
);
// A sentence that wraps around its own strong words, set tight.
// RIGHT
export const WordsWithinWords = () => <Page><p style={{ width: 200, lineHeight: 1 }}>The ship <strong>Alba of the northern harbour</strong> arrives on Thursday <em>at noon</em> and leaves at night</p></Page>;
// A header that stays: what it covers after scrolling can be scrolled back out.
// RIGHT
export const StaysAtTheTop = () => (
  <Page style={{ paddingTop: 0 }}>
    <div style={{ position: "sticky", top: 0, background: "#eee", alignSelf: "stretch", height: 48 }}>Berths</div>
    {Array.from({ length: 60 }, (_, i) => <p key={i} style={{ margin: 0 }}>Ship number {i}</p>)}
  </Page>
);

// Labels set aslant, one close beside the next: the boxes around them cross, and the words do not.
// RIGHT
export const Aslant = () => (
  <Page>
    <div style={{ display: "flex", gap: 6, padding: 40 }}>{["Wednesday", "Thursday", "Saturday"].map((d) => <span key={d} style={{ display: "inline-block", width: 20, height: 20, whiteSpace: "nowrap", transform: "rotate(-45deg)" }}>{d}</span>)}</div>
  </Page>
);
// A button that stays in the corner of a list: rows pass under it as the list is scrolled, and can be scrolled out again.
// RIGHT
export const RowsPassUnder = () => (
  <Page>
    <div style={{ position: "relative" }}>
      <div tabIndex={0} style={{ height: 200, width: 260, overflow: "auto", paddingTop: 60 }}>{Array.from({ length: 30 }, (_, i) => <p key={i} style={{ margin: 0 }}>Ship number {i}</p>)}</div>
      <Big style={{ position: "absolute", top: 0, left: 0, width: 90 }}>Close</Big>
    </div>
  </Page>
);

// ---------------------------------------------------------------- 5. What holds content is not squeezed to nothing.

// The head and the foot take the whole height, and the list between them has none left.
// FAULT nothing-squeezed desk phone low
export const ListSqueezedOut = () => (
  <Page>
    <div style={{ display: "flex", flexDirection: "column", height: 200, width: 300 }}>
      <div style={{ height: 120, flex: "none" }}>Head</div>
      <div tabIndex={0} style={{ flex: "1 1 0", minHeight: 0, overflow: "auto" }}><p>Alba</p><p>Brava</p></div>
      <div style={{ height: 80, flex: "none" }}>Foot</div>
    </div>
  </Page>
);
// FAULT nothing-squeezed desk phone low
export const SliverOfAList = () => <Page><div tabIndex={0} style={{ height: 5, overflow: "auto", width: 200 }}><p>Alba</p></div></Page>;
// An icon that the words beside it push to nothing.
// FAULT nothing-squeezed desk phone low
export const IconPushedAway = () => <Page><div style={{ display: "flex", width: 120 }}><Icon style={{ minWidth: 0, flexShrink: 1 }} /><span style={{ whiteSpace: "nowrap", flex: "none" }}>Arrivals and departures</span></div></Page>;
// FAULT nothing-squeezed desk phone low
export const FieldWithoutRoom = () => <Page><div style={{ display: "flex", width: 200 }}><input aria-label="Find" style={{ minWidth: 0, width: 0, padding: 0, border: 0, height: 48 }} /><span style={{ flex: "none", width: 200 }}>Find a ship</span></div></Page>;
// A box of no height that cuts off: it may have been shut on purpose, and nothing says so.
// MAYBE nothing-squeezed desk phone low
export const ShutWithoutSaying = () => <Page><div style={{ height: 0, overflow: "hidden" }}><p>Alba</p></div><p>Berths</p></Page>;
// Nothing is cut off, and the words lie over what follows.
// MAYBE nothing-squeezed desk phone low
export const NoRoomTaken = () => <Page><div style={{ height: 0 }}><p style={{ margin: 0 }}>Alba</p></div><div style={{ height: 40 }} /></Page>;
// Shut, and it says so: by itself, or by the button that opens it.
// RIGHT
export const ShutAndSaysSo = () => (
  <Page>
    <div aria-hidden="true" inert style={{ display: "grid", gridTemplateRows: "0fr" }}><div style={{ overflow: "hidden" }}><p>Alba</p></div></div>
    <Big aria-expanded="false" aria-controls="more">More</Big>
    <div id="more" style={{ height: 0, overflow: "hidden" }}><p>Brava</p></div>
  </Page>
);
// Things of no size that hold nothing to see: what something floats from, a store of shapes, a field for a screen reader.
// RIGHT
export const NoSizeOnPurpose = () => (
  <Page>
    <div style={{ position: "relative", width: 0, height: 0 }}><div role="tooltip" style={{ position: "absolute", top: 0, left: 0, width: 160 }}>Built in 2026</div></div>
    <div style={{ height: 40 }} />
    <svg width={0} height={0}><defs><path id="hull" d="M0 0h4" /></defs></svg>
    <span className="sr-only"><button>Skip the list</button></span>
    <input aria-hidden="true" tabIndex={-1} style={{ position: "absolute", opacity: 0, width: 0, height: 0 }} />
    <div style={{ display: "contents" }}><p>Berths</p></div>
  </Page>
);
// A line of one line's height, and a part that scrolls which shows more than one line.
// RIGHT
export const JustRoomEnough = () => <Page><div style={{ height: 20, lineHeight: "20px", overflow: "hidden" }}>Alba</div><div tabIndex={0} style={{ height: 60, overflow: "auto", width: 200 }}><p>Brava</p><p>Cala</p></div></Page>;

// ---------------------------------------------------------------- 6. What is marked hidden is not drawn.

// Another class of the same weight comes later in the stylesheet and wins.
// FAULT hidden-is-gone desk phone low
export const ClassBeaten = () => <Page><div className="inline-flex hidden">Draft</div></Page>;
// FAULT hidden-is-gone desk phone low
export const ClassBeatenByStyle = () => <Page><div className="hidden" style={{ display: "block" }}>Draft</div></Page>;
// Shown from a wide window on, says the class. It is shown in a narrow one too.
// FAULT hidden-is-gone phone low
export const ShownTooEarly = () => <Page><div className="hidden lg:block" style={{ display: "block" }}>Draft</div></Page>;
// A style written on the element with the greatest weight beats the attribute.
// FAULT hidden-is-gone desk phone low
export const AttributeBeaten = () => <Page><div hidden ref={(e) => e?.style.setProperty("display", "block", "important")}>Draft</div></Page>;
// RIGHT
export const Hidden = () => <Page><div hidden style={{ display: "flex" }}>Draft</div><div className="hidden">Draft</div><p>Berths</p></Page>;
// The class gives way at a width or in a state, as it is written to.
// RIGHT
export const GivesWay = () => (
  <Page>
    <p className="hidden sm:block">On a wide window</p>
    <p className="hidden max-sm:block">On a narrow one</p>
    <p className="hidden data-[sample-on]:block" data-sample-on="">In a state</p>
  </Page>
);
// Words that only look like the mark: hidden from a screen reader, or cutting off.
// RIGHT
export const LooksLikeHidden = () => <Page><div aria-hidden="true">Ornament</div><div className="overflow-hidden">Berths</div></Page>;

// ---------------------------------------------------------------- 7. Two different things do not read the same.

// MAYBE told-apart desk phone low
export const TwoEdits = () => <Page><div style={{ display: "flex", gap: 8 }}><span>Name and berth</span><Big>Edit</Big><Big>Edit</Big></div></Page>;
// Two buttons with a picture each and no words.
// MAYBE told-apart desk phone low
export const TwoWithoutNames = () => <Page><div style={{ display: "flex", gap: 8 }}><Big><Icon /></Big><Big><Icon /></Big></div></Page>;
// Shown words that differ, and one name over both.
// MAYBE told-apart desk phone low
export const OneNameOverBoth = () => <Page><div style={{ display: "flex", gap: 8 }}><Big aria-label="Open">Berth four</Big><Big aria-label="Open">Berth six</Big></div></Page>;
// Each stands in an item of its own, and the items say nothing else.
// MAYBE told-apart desk phone low
export const ItemsThatSayNothing = () => <Page><ul style={{ display: "flex", gap: 8 }}><li><Big>Remove</Big></li><li><Big>Remove</Big></li></ul></Page>;
// MAYBE told-apart desk phone low
export const TwoReadMores = () => <Page><div style={{ display: "flex", flexDirection: "column" }}><a href="#tide" style={{ display: "block", minHeight: 48 }}>Read more</a><a href="#wind" style={{ display: "block", minHeight: 48 }}>Read more</a></div></Page>;
// Two ways to one place, and two buttons that their rows tell apart.
// RIGHT
export const SameOrToldByTheRow = () => (
  <Page>
    <div><a href="#alba" style={{ display: "block", minHeight: 48, minWidth: 48 }}>Alba</a><a href="#alba" style={{ display: "block", minHeight: 48, minWidth: 48 }}>Alba</a></div>
    <ul>{["Robin", "Sam"].map((n) => <li key={n}><span>{n}</span> <Big>Remove</Big></li>)}</ul>
  </Page>
);
// What a screen reader adds tells them apart: a description, or words that only it reads.
// RIGHT
export const ToldByWhatIsRead = () => (
  <Page>
    <div style={{ display: "flex", gap: 8 }}>
      <Big aria-describedby="a">Edit</Big>
      <Big aria-describedby="b">Edit</Big>
    </div>
    <span id="a" className="sr-only">the name</span>
    <span id="b" className="sr-only">the berth</span>
    <div style={{ display: "flex", gap: 8 }}>
      <Big>Open <span className="sr-only">berth four</span></Big>
      <Big>Open <span className="sr-only">berth six</span></Big>
    </div>
  </Page>
);
// The same button at the head and at the foot of a long page is not beside itself.
// RIGHT
export const HeadAndFoot = () => <Page><Big>Save</Big><div style={{ height: 300, flex: "none" }}>Rows</div><Big>Save</Big></Page>;
// In groups with names of their own.
// RIGHT
export const ToldByTheGroup = () => <Page><div style={{ display: "flex", gap: 8 }}><fieldset><legend>Tide</legend><Big>Add</Big></fieldset><fieldset><legend>Wind</legend><Big>Add</Big></fieldset></div></Page>;

// ---------------------------------------------------------------- 8. A thing to press is at least 44 pixels on a phone.

const small: React.CSSProperties = { height: 24, padding: "0 8px", background: "#ddd", flex: "none" };
// MAYBE easy-to-press phone
export const SmallButton = () => <Page><button style={small}>Edit</button></Page>;
// MAYBE easy-to-press phone
export const BareCheckbox = () => <Page><input type="checkbox" aria-label="Choose Alba" /></Page>;
// The area a finger needs is there, and the frame around cuts it off.
// MAYBE easy-to-press phone
export const AreaCutOff = () => <Page><div style={{ overflow: "hidden", height: 24 }}><button className="touch-area" style={small}>Edit</button></div></Page>;
// Each of the two has an area of 44, and they stand 8 apart: the areas lie on each other.
// MAYBE easy-to-press phone
export const AreasOnEachOther = () => <Page style={{ gap: 4 }}><button className="touch-area" style={{ ...small, width: 80 }}>Edit</button><button className="touch-area" style={{ ...small, width: 80 }}>Remove</button></Page>;
// A field of one line with no label that a finger could press for it.
// MAYBE easy-to-press phone
export const LowField = () => <Page><input aria-label="Find" style={{ height: 28, width: 200, border: "1px solid gray" }} /></Page>;
// Low, with the theme's area around it and room for the area.
// RIGHT
export const WithItsArea = () => <Page style={{ gap: 40, paddingTop: 40 }}><button className="touch-area" style={{ ...small, width: 80 }}>Edit</button><button className="touch-area" style={{ ...small, width: 80 }}>Remove</button></Page>;
// The areas cross by a few pixels, and the one that is covered is wide enough to keep its 44.
// RIGHT
export const AreasCrossAndKeepEnough = () => <Page><div style={{ display: "flex", gap: 4, paddingTop: 20 }}><button className="touch-area" style={{ ...small, width: 80 }}>Undo</button><button className="touch-area" style={{ ...small, width: 24, padding: 0 }}>×</button></div></Page>;
// The area reaches over a field that is not placed: the area lies on top, and the field is high enough without it.
// RIGHT
export const AreaOverAField = () => <Page style={{ gap: 2 }}><button className="touch-area" style={{ ...small, width: 80, marginTop: 20 }}>Insert</button><textarea aria-label="Description" style={{ height: 120, width: 200, border: "1px solid gray" }} /></Page>;
// The label is the place to press, and a link in a sentence is as large as its words.
// RIGHT
export const LabelAndSentence = () => (
  <Page>
    <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 48 }}><input type="checkbox" /> Choose Alba</label>
    <p>Read <a href="#tide">the tide table</a> before you leave.</p>
    <div><label htmlFor="who" style={{ display: "block", height: 24 }}>Skipper of the ship</label><input id="who" style={{ height: 28, width: 200, border: "1px solid gray" }} /></div>
  </Page>
);
// What cannot be pressed now needs no room.
// RIGHT
export const NotToBePressed = () => (
  <Page>
    <button disabled style={small}>Edit</button>
    <div inert><button style={small}>Edit this</button></div>
    <span className="sr-only"><a href="#main">Skip to the content</a></span>
    <p>Berths</p>
  </Page>
);
