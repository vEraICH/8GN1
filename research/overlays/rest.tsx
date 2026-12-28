// The page for a phone, for the hover card and the tooltip (`?show=hover`). A finger cannot rest on a thing without pressing
// it, so a tap must open neither, and the control must get its tap. When the app opens one, it stands in its place.
// A person taps; the page says in words what happened, and ends with one line, like phone.tsx.
import * as React from "react";
import { Button } from "../../packages/ui/src/components/button/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../../packages/ui/src/components/hover-card/hover-card";
import { Input } from "../../packages/ui/src/components/input/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../../packages/ui/src/components/tooltip/tooltip";

const TAPS = ["The map", "Save", "Words"] as const, SHOWS = ["Show the card", "Show the words"] as const;
type Name = (typeof TAPS)[number] | (typeof SHOWS)[number];
const panel = () => [...document.querySelectorAll<HTMLElement>("[data-panel]")].find((e) => e.dataset.state !== "closed" && e.getBoundingClientRect().width);
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

export function Rest() {
  const [card, setCard] = React.useState(false), [tip, setTip] = React.useState(false);
  const [last, setLast] = React.useState("Ready. Tap the words The map.");
  const [seen, setSeen] = React.useState<Partial<Record<Name, { good: boolean; words: string }>>>({});
  const say = (name: Name, good: boolean, words: string) => { setLast(`${name}: ${words}`); setSeen((all) => ({ ...all, [name]: { good: good && all[name]?.good !== false, words } })); };
  const arrived = async (name: Name) => { await wait(900); const p = panel(); say(name, !p, p ? "your tap opened something, and it must NOT." : "your tap arrived, and nothing opened."); };
  const show = async (name: Name, control: string, set: (open: boolean) => void) => {
    set(true);
    await wait(600);
    const p = panel()?.getBoundingClientRect(), c = document.querySelector(`[data-b="${control}"]`)!.getBoundingClientRect();
    const beside = p && Math.min(Math.abs(p.top - c.bottom), Math.abs(c.top - p.bottom)) < 10 && p.left > -1 && p.right < document.documentElement.clientWidth + 1;
    say(name, Boolean(beside), !p ? "NOTHING opened." : beside ? `opened beside ${control}. Now tap the empty place.` : `opened, but NOT beside ${control}.`);
    if (!beside) return;
    for (let i = 0; i < 600 && panel(); i++) await wait(50);
    say(name, true, panel() ? "still open after half a minute." : "opened, and closed again.");
  };
  const wrong = Object.entries(seen).filter(([, s]) => !s.good).map(([n, s]) => `${n}: ${s.words}`);
  const left = [...TAPS, ...SHOWS].filter((n) => !seen[n] || (SHOWS as readonly string[]).includes(n) && !seen[n]!.words.endsWith("closed again."));
  const end = wrong.length ? `Something did not work. ${wrong.join(" ")}` : left.length ? `Not finished. Still to do: ${left.join(", ")}.` : "Everything worked. You are done.";
  const done = wrong.length > 0 || left.length === 0;
  React.useEffect(() => { if (done) fetch("./found", { method: "POST", body: `Hover card and tooltip: ${end}\n${navigator.userAgent}` }).catch(() => {}); }, [done, end]);
  return (
    <TooltipProvider>
      <main className="grid gap-3 p-4 text-small role-default">
        <h1 className="text-title role-strong">Five things to tap</h1>
        <p>Tap The map, Save and the field. Nothing may open. Then tap each Show button, and the empty place.</p>
        <p data-last role="status" className="overflow-hidden corner-sm border border-border-strong px-3 py-2 font-medium" style={{ height: 60 }}>{last}</p>
        <p data-end className="overflow-hidden font-medium" style={{ height: 60 }}>{end}</p>
        <div data-empty className="corner-md border border-dashed border-border p-4 text-center role-subtle">The empty place</div>
        <div className="flex gap-3">
          <Button variant="secondary" data-b="Show the card" onClick={() => show("Show the card", "The map", setCard)}>Show the card</Button>
          <Button variant="secondary" data-b="Show the words" onClick={() => show("Show the words", "Save", setTip)}>Show the words</Button>
        </div>
        {/* Room for the tooltip, which opens upwards. */}
        <div className="flex items-center gap-3 pt-8">
          <Tooltip open={tip} onOpenChange={setTip}>
            <TooltipTrigger asChild><Button data-b="Save" onClick={() => arrived("Save")}>Save</Button></TooltipTrigger>
            <TooltipContent data-panel="">Keep what you wrote</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild><Input data-b="Words" aria-label="Words" placeholder="Words" onFocus={() => arrived("Words")} /></TooltipTrigger>
            <TooltipContent data-panel="">Two letters or more</TooltipContent>
          </Tooltip>
        </div>
        <p>
          Blocked by{" "}
          <HoverCard open={card} onOpenChange={setCard}>
            <HoverCardTrigger asChild><a href="#map" data-b="The map" className="underline" onClick={(e) => { e.preventDefault(); arrived("The map"); }}>The map</a></HoverCardTrigger>
            <HoverCardContent data-panel=""><div className="p-3"><b>Redraw the harbour map</b><br />Task 18 in Harbour redesign</div></HoverCardContent>
          </HoverCard>
          .
        </p>
        <div style={{ height: 420 }} />
      </main>
    </TooltipProvider>
  );
}
