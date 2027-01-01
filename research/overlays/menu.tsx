// The page for a phone, for the menu (`?show=menu`). Four things to do: choose an action, turn a setting, answer a question
// that an item asks, and slide a long menu. A person taps; the page says in words what happened, and ends with one line.
import * as React from "react";
import { Button } from "../../packages/ui/src/components/button/button";
import { ConfirmDialog } from "../../packages/ui/src/components/confirm-dialog/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSwitchItem, DropdownMenuTrigger } from "../../packages/ui/src/components/dropdown-menu/dropdown-menu";

const CITIES = "Accra Berlin Bogotá Cairo Dublin Hanoi Lima Lisbon London Madrid Nairobi Oslo Paris Quito Rome Seoul Tokyo Vienna Warsaw Zagreb".split(" ");
const JOBS = {
  Rename: "Tap Actions, then Rename.",
  Setting: "Tap Actions, then Show done. The menu stays open. Then tap the empty place.",
  Delete: "Tap Actions, then Delete. Answer with Keep.",
  City: "Tap Cities. Slide the list with a finger, then tap a city.",
} as const;
type Job = keyof typeof JOBS;
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const shown = () => [...document.querySelectorAll<HTMLElement>("[data-panel]")].some((e) => e.dataset.state === "open" && e.getBoundingClientRect().width);

export function Menu() {
  const [seen, setSeen] = React.useState<Partial<Record<Job, { good: boolean; words: string }>>>({});
  const [done, setDone] = React.useState(false), [asks, setAsks] = React.useState(false);
  const times = React.useRef({ Rename: 0, Setting: 0, Delete: 0, City: 0 }), turned = React.useRef(false);
  const say = (job: Job, good: boolean, words: string) => setSeen((all) => ({ ...all, [job]: { good: good && all[job]?.good !== false, words } }));
  /** An action came. It must come once, and the menu must be gone. */
  const came = async (job: Job, what: string) => {
    const n = ++times.current[job];
    await wait(700);
    if (n !== times.current[job]) return;
    say(job, n === 1 && !shown(), n > 1 ? `${what} came ${n} times, and that is WRONG.` : shown() ? `${what} came, and the menu is STILL open.` : `It worked: ${what} came once.`);
  };
  const turn = async (next: boolean) => {
    setDone(next);
    turned.current = true;
    const n = ++times.current.Setting;
    await wait(700);
    if (n !== times.current.Setting) return;
    if (n > 1 || !shown()) say("Setting", false, n > 1 ? `the setting turned ${n} times, and that is WRONG.` : "the menu closed, and that is WRONG.");
  };
  const changed = async (open: boolean) => {
    if (open || !turned.current) return;
    turned.current = false;
    await wait(700);
    say("Setting", !shown(), shown() ? "the menu did NOT close." : "It worked: it turned once, and the menu closed after it.");
  };
  const jobs = Object.keys(JOBS) as Job[], bad = jobs.filter((j) => seen[j]?.good === false), left = jobs.filter((j) => !seen[j]);
  const end = bad.length ? `Something did not work: ${bad.join(", ")}.` : left.length ? `Not finished. Still to do: ${left.join(", ")}.` : "Everything worked. You are done.";
  const over = bad.length > 0 || !left.length;
  React.useEffect(() => { if (over) fetch("./found", { method: "POST", body: `Menu: ${end}\n${JSON.stringify(seen)}\n${navigator.userAgent}` }).catch(() => {}); }, [over]); // eslint-disable-line
  return (
    <main className="grid gap-3 p-4 text-small role-default">
      <h1 className="text-title role-strong">Two menus to try</h1>
      {/* Every line that changes has a fixed height: a page that moves under an open menu would spoil the test. */}
      {jobs.map((j) => <p key={j} className="overflow-hidden" style={{ height: 40 }}><b>{j}.</b> <span data-said={j}>{seen[j]?.words ?? JOBS[j]}</span></p>)}
      <p data-end className={`overflow-hidden ${over ? "role-strong" : "role-subtle"}`} style={{ height: 40 }}>{end}</p>
      {/* The empty place stands between the two buttons. A menu opens above or below its button, so none lies on it. */}
      <div className="flex justify-between gap-3">
        <DropdownMenu onOpenChange={changed}>
          <DropdownMenuTrigger asChild><Button variant="secondary" data-b="Actions">Actions</Button></DropdownMenuTrigger>
          <DropdownMenuContent align="start" data-panel="">
            <DropdownMenuItem onSelect={() => came("Rename", "Rename")}>Rename</DropdownMenuItem>
            <DropdownMenuItem disabled onSelect={() => say("Rename", false, "Move is disabled, and it came.")}>Move</DropdownMenuItem>
            <DropdownMenuSwitchItem checked={done} onCheckedChange={turn}>Show done</DropdownMenuSwitchItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setAsks(true)}>Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <div data-empty data-b="empty" className="flex min-w-0 flex-1 items-center justify-center corner-md border border-dashed border-border role-subtle">The empty place</div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="secondary" data-b="Cities">Cities</Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" data-panel="">
            {CITIES.map((c) => <DropdownMenuItem key={c} onSelect={() => came("City", c)}>{c}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ConfirmDialog open={asks} onOpenChange={(open) => { setAsks(open); if (!open) void came("Delete", "your answer"); }} title="Delete it?" description="Nothing is deleted here."
        confirmLabel="Delete it" cancelLabel="Keep" onConfirm={() => { setAsks(false); say("Delete", false, "the dialog was answered with Delete it."); }} />
      <div style={{ height: 420 }} />
    </main>
  );
}
