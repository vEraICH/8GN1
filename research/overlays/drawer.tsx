// The page for a phone, for the shell's drawer (`?show=drawer`). Four things to do: choose a place, close it beside the
// drawer, press "Undo" on a toast over it, and choose from "More actions". A person taps; the page says in words what
// happened, and ends with one line. The page is long, so that one can see whether it scrolls behind the drawer.
import * as React from "react";
import { Breadcrumb, Breadcrumbs } from "../../packages/ui/src/components/breadcrumbs/breadcrumbs";
import { Button } from "../../packages/ui/src/components/button/button";
import { Shell, ShellActions, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavFooter, ShellNavItem } from "../../packages/ui/src/components/shell/shell";
import { Toast, ToastAction, ToastProvider, ToastTitle, ToastViewport } from "../../packages/ui/src/components/toast/toast";
import { TooltipProvider } from "../../packages/ui/src/components/tooltip/tooltip";

const JOBS = {
  Place: "Tap the three lines at the top left, then Tides.",
  Beside: "Open it again and tap beside it.",
  Toast: "Open it again. Tap Move the boat, then Undo on the message.",
  Actions: "Close it. Tap the three dots, then Print.",
} as const;
type Job = keyof typeof JOBS;
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const isOpen = () => !!document.querySelector("[data-8gn1-shell-drawer][open]");
/** The names by which the check finds what the shell draws by itself. */
const NAMES = { 'header [aria-haspopup="dialog"]': "Menu", "[data-8gn1-shell-actions] [aria-haspopup]": "More", '[aria-label="Close the navigation"]': "Close" };

export function Drawer() {
  const [seen, setSeen] = React.useState<Partial<Record<Job, { good: boolean; words: string }>>>({});
  const [at, setAt] = React.useState("Berths"), [toast, setToast] = React.useState(0);
  const came = React.useRef<Record<string, number>>({}), under = React.useRef(0);
  const say = (job: Job, good: boolean, words: string) => setSeen((all) => ({ ...all, [job]: { good: good && all[job]?.good !== false, words } }));
  const once = async (job: Job, name: string, open: boolean) => {
    const n = (came.current[name] = (came.current[name] ?? 0) + 1);
    await wait(700);
    if (n !== came.current[name]) return;
    const right = isOpen() === open;
    say(job, n === 1 && right, n > 1 ? `${name} came ${n} times, and that is WRONG.` : right ? `It worked: ${name} came once, and the drawer is ${open ? "still open" : "closed"}.` : `${name} came, and the drawer is ${open ? "CLOSED" : "still OPEN"}.`);
  };
  // The page looks by itself whether the drawer closed without anything else being pressed.
  React.useEffect(() => {
    let was = false, before = "";
    const all = () => JSON.stringify(came.current);
    const look = setInterval(() => {
      for (const [q, name] of Object.entries(NAMES)) document.querySelector<HTMLElement>(q)?.setAttribute("data-b", name);
      for (const item of document.querySelectorAll<HTMLElement>("[role=menuitem]")) item.dataset.b = item.textContent!;
      const is = isOpen();
      if (is && !was) before = all();
      if (!is && was && before === all()) say("Beside", !under.current, under.current ? "The press went through to the page, and that is WRONG." : "It worked: it closed, and nothing else was pressed.");
      was = is;
    }, 100);
    return () => clearInterval(look);
  }, []);
  const jobs = Object.keys(JOBS) as Job[], bad = jobs.filter((j) => seen[j]?.good === false), left = jobs.filter((j) => !seen[j]);
  const end = bad.length ? `Something did not work: ${bad.join(", ")}.` : left.length ? `Not finished. Still to do: ${left.join(", ")}.` : "Everything worked. You are done.";
  const over = bad.length > 0 || !left.length;
  React.useEffect(() => { if (over) fetch("./found", { method: "POST", body: `Drawer: ${end}\n${JSON.stringify(seen)}\n${navigator.userAgent}` }).catch(() => {}); }, [over]); // eslint-disable-line
  const place = (name: string) => (
    <ShellNavItem key={name} href={`#${name}`} data-b={name} current={at === name} icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="8" /></svg>} onClick={(event) => { event.preventDefault(); setAt(name); void once("Place", name, false); }}>{name}</ShellNavItem>
  );
  return (
    <TooltipProvider>
      <ToastProvider duration={60_000}>
        <Shell>
          <ShellNav label="Main">
            <ShellBrand name="Harbour" />
            {["Today", "Berths", "Tides", "Repairs"].map(place)}
            <ShellNavFooter><Button variant="secondary" data-b="Move the boat" onClick={() => setToast((n) => n + 1)}>Move the boat</Button></ShellNavFooter>
          </ShellNav>
          <ShellBar>
            <Breadcrumbs><Breadcrumb href="#harbour">Harbour</Breadcrumb><Breadcrumb current>{at}</Breadcrumb></Breadcrumbs>
            <ShellActions><Button variant="secondary" onClick={() => void once("Actions", "Print", false)}>Print</Button><Button>New</Button></ShellActions>
          </ShellBar>
          <ShellMain className="text-small">
            {jobs.map((j) => <p key={j} className="overflow-hidden" style={{ height: 44 }}><b>{j}.</b> <span data-said={j}>{seen[j]?.words ?? JOBS[j]}</span></p>)}
            <p data-end className={`overflow-hidden ${over ? "role-strong" : "role-subtle"}`} style={{ height: 40 }}>{end}</p>
            <div data-empty className="corner-md border border-dashed border-border p-4 text-center role-subtle">The empty place</div>
            <div className="flex justify-end pt-4"><Button variant="secondary" data-b="Under" onClick={() => void under.current++}>Under</Button></div>
            <div style={{ height: 1600 }} />
          </ShellMain>
        </Shell>
        {toast ? (
          <Toast key={toast} data-b="Moved" onOpenChange={() => setToast(0)}>
            <ToastTitle>Boat moved to berth 14</ToastTitle>
            <ToastAction altText="Undo" data-b="Undo" onClick={() => void once("Toast", "Undo", true)}>Undo</ToastAction>
          </Toast>
        ) : null}
        <ToastViewport />
      </ToastProvider>
    </TooltipProvider>
  );
}
