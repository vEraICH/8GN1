// The page for a phone, for the shell's folded navigation (`?show=section`). Two things to do: go to a place in the small
// panel that a section's icon opens, and close the panel by a tap beside it. A person taps; the page says in words what
// happened, and ends with one line. A phone held upright never folds the navigation, so this page is drawn 720 pixels wide
// (run.mjs), as a phone held sideways or a small tablet has it.
import * as React from "react";
import { Shell, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavItem, ShellNavSection } from "../../packages/ui/src/components/shell/shell";
import { TooltipProvider } from "../../packages/ui/src/components/tooltip/tooltip";

const JOBS = {
  Place: "Tap B at the left, then South quay.",
  Beside: "Tap R at the left. Then tap the empty place.",
} as const;
type Job = keyof typeof JOBS;
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const panels = () => [...document.querySelectorAll<HTMLElement>("[data-8gn1-popover-content]")];
const shown = () => panels().find((e) => e.dataset.state === "open" && e.getBoundingClientRect().width);

export function Section() {
  const [seen, setSeen] = React.useState<Partial<Record<Job, { good: boolean; words: string }>>>({});
  const [at, setAt] = React.useState("North quay");
  const times = React.useRef(0);
  const say = (job: Job, good: boolean, words: string) => setSeen((all) => ({ ...all, [job]: { good: good && all[job]?.good !== false, words } }));
  const go = async (name: string) => {
    setAt(name);
    if (name !== "South quay") return;
    const n = ++times.current;
    await wait(700);
    if (n !== times.current) return;
    const there = location.hash === "#South-quay";
    say("Place", n === 1 && there && !shown(), n > 1 ? `South quay came ${n} times, and that is WRONG.` : !there ? "South quay came, but its link did NOT work." : shown() ? "South quay came, and the panel is STILL open." : "It worked: South quay came once.");
  };
  React.useEffect(() => {
    // The check looks for `data-panel`, and the section makes its own panel.
    const mark = new MutationObserver(() => panels().forEach((e) => e.dataset.panel ?? (e.dataset.panel = "")));
    mark.observe(document, { childList: true, subtree: true });
    let was = false;
    const look = setInterval(() => {
      const is = shown()?.textContent?.startsWith("Repairs") ?? false;
      if (was && !is) say("Beside", !shown(), shown() ? "Another panel is open, and that is WRONG." : "It worked: it opened, and it closed again.");
      was = is;
    }, 100);
    return () => {
      mark.disconnect();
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
  React.useEffect(() => { if (over) fetch("./found", { method: "POST", body: `Section: ${end}\n${JSON.stringify(seen)}\n${navigator.userAgent}` }).catch(() => {}); }, [over]); // eslint-disable-line
  return (
    <TooltipProvider>
      <Shell>
        <ShellNav label="Main">
          <ShellBrand name="Harbour" />
          <ShellNavSection label="Berths" data-b="Berths">{["North quay", "South quay", "Fuel dock"].map(place)}</ShellNavSection>
          <ShellNavSection label="Repairs" data-b="Repairs">{["Planned", "Done"].map(place)}</ShellNavSection>
        </ShellNav>
        <ShellBar>Harbour</ShellBar>
        <ShellMain>
          <div className="grid gap-3 role-default">
            {/* Far enough from the left that no panel lies on it. */}
            <div data-empty className="corner-md border border-dashed border-border p-4 text-center role-subtle" style={{ marginInlineStart: 280 }}>The empty place</div>
            <div style={{ height: 160 }} />
            {jobs.map((j) => <p key={j} className="overflow-hidden" style={{ height: 40 }}><b>{j}.</b> <span data-said={j}>{seen[j]?.words ?? JOBS[j]}</span></p>)}
            <p data-end className={`overflow-hidden ${over ? "role-strong" : "role-subtle"}`} style={{ height: 40 }}>{end}</p>
          </div>
        </ShellMain>
      </Shell>
    </TooltipProvider>
  );
}
