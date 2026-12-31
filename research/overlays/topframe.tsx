// The page for a phone, for the shell's top frame (`?show=top`). Three things to do: go to a place behind "More", close
// "More" by a tap beside it, and go to a place in a section's panel. A person taps; the page says in words what happened,
// and ends with one line. A phone held upright has the drawer and no row, so this page is drawn 720 pixels wide
// (run.mjs), as a phone held sideways or a small tablet has it.
import * as React from "react";
import { Shell, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavItem, ShellNavSection } from "../../packages/ui/src/components/shell/shell";
import { TooltipProvider } from "../../packages/ui/src/components/tooltip/tooltip";

const JOBS = {
  Place: "Tap More, then Reports.",
  Beside: "Tap More. Then tap the empty place.",
  Section: "Tap Berths, then South quay.",
} as const;
type Job = keyof typeof JOBS;
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const panels = () => [...document.querySelectorAll<HTMLElement>("[data-8gn1-popover-content]")];
const shown = () => panels().find((e) => e.dataset.state === "open" && e.getBoundingClientRect().width);
const PLACES = ["Today", "Arrivals", "Tides", "Tasks", "Repairs", "Files", "Reports"];

export function TopFrame() {
  const [seen, setSeen] = React.useState<Partial<Record<Job, { good: boolean; words: string }>>>({});
  const [at, setAt] = React.useState("Today");
  const times = React.useRef<Record<string, number>>({});
  const chose = React.useRef(false);
  const say = (job: Job, good: boolean, words: string) => setSeen((all) => ({ ...all, [job]: { good: good && all[job]?.good !== false, words } }));
  const go = async (name: string) => {
    chose.current = true;
    setAt(name);
    if (name !== "Reports" && name !== "South quay") return;
    const job: Job = name === "Reports" ? "Place" : "Section";
    const n = (times.current[name] = (times.current[name] ?? 0) + 1);
    await wait(700);
    if (n !== times.current[name]) return;
    const there = location.hash === `#${name.replace(" ", "-")}`;
    // In the row: seen there, and no copy of it left open.
    const inRow = name === "South quay" || [...document.querySelectorAll<HTMLElement>("[data-8gn1-shell-nav] a")].some((a) => a.textContent === name && getComputedStyle(a).visibility !== "hidden" && !a.closest("[data-8gn1-popover-content]"));
    say(job, n === 1 && there && !shown() && inRow, n > 1 ? `${name} came ${n} times, and that is WRONG.` : !there ? `${name} came, but its link did NOT work.` : shown() ? `${name} came, and the panel is STILL open.` : !inRow ? `${name} came, but it is NOT in the row.` : `It worked: ${name} came once.`);
  };
  React.useEffect(() => {
    // The check looks for `data-panel` and `data-b`, and the shell makes its own panels and its own "More".
    const mark = () => {
      panels().forEach((e) => e.dataset.panel ?? (e.dataset.panel = ""));
      const more = document.querySelector<HTMLElement>("[data-8gn1-shell-more]");
      if (more && !more.dataset.b) more.dataset.b = "More";
    };
    const marks = new MutationObserver(mark);
    marks.observe(document, { childList: true, subtree: true });
    mark();
    let was = false;
    const look = setInterval(() => {
      // "More" closed again with nothing chosen.
      const is = shown()?.hasAttribute("data-8gn1-shell-more-panel") ?? false;
      if (is && !was) chose.current = false;
      if (was && !is && !chose.current) say("Beside", !shown(), shown() ? "Another panel is open, and that is WRONG." : "It worked: it opened, and it closed again.");
      was = is;
    }, 100);
    return () => {
      marks.disconnect();
      clearInterval(look);
    };
  }, []);
  const place = (name: string) => (
    <ShellNavItem key={name} href={`#${name.replace(" ", "-")}`} current={at === name} onClick={() => go(name)}>
      {name}
    </ShellNavItem>
  );
  const jobs = Object.keys(JOBS) as Job[], bad = jobs.filter((j) => seen[j]?.good === false), left = jobs.filter((j) => !seen[j]);
  const end = bad.length ? `Something did not work: ${bad.join(", ")}.` : left.length ? `Not finished. Still to do: ${left.join(", ")}.` : "Everything worked. You are done.";
  const over = bad.length > 0 || !left.length;
  React.useEffect(() => { if (over) fetch("./found", { method: "POST", body: `Top: ${end}\n${JSON.stringify(seen)}\n${navigator.userAgent}` }).catch(() => {}); }, [over]); // eslint-disable-line
  return (
    <TooltipProvider>
      <Shell nav="top">
        <ShellNav label="Main">
          <ShellBrand name="Harbour" />
          <ShellNavSection label="Berths" data-b="Berths">{["North quay", "South quay", "Fuel dock"].map(place)}</ShellNavSection>
          {PLACES.map(place)}
          <ShellNavItem href="#account">Mara Lindholm Bartholomew</ShellNavItem>
        </ShellNav>
        <ShellBar>Harbour</ShellBar>
        {/* The check's first finger goes into this part, at the edge of the screen: nothing there can be pressed. */}
        <ShellMain data-b="nothing">
          <div className="grid gap-3 role-default">
            {/* Far enough down that no panel lies on it. */}
            <div style={{ height: 220 }} />
            <div data-empty className="corner-md border border-dashed border-border p-4 text-center role-subtle">The empty place</div>
            {jobs.map((j) => <p key={j} className="overflow-hidden" style={{ height: 40 }}><b>{j}.</b> <span data-said={j}>{seen[j]?.words ?? JOBS[j]}</span></p>)}
            <p data-end className={`overflow-hidden ${over ? "role-strong" : "role-subtle"}`} style={{ height: 40 }}>{end}</p>
          </div>
        </ShellMain>
      </Shell>
    </TooltipProvider>
  );
}
