// The page for a phone, for the dialog (`?show=dialog`). Four things to do: write in a field while the keyboard is up, press
// beside the dialog, scroll a list in a large one, and let the app go elsewhere on the page. A person taps; the page says in words what happened, and ends with one line.
// Under the place that is pressed lies a button of the page. It must hear nothing.
import * as React from "react";
import { Button } from "../../packages/ui/src/components/button/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../packages/ui/src/components/dialog/dialog";
import { Input } from "../../packages/ui/src/components/input/input";

const JOBS = {
  Field: "Tap Rename. Tap the field and type a letter. Tap Save.",
  Beside: "Tap Look. Push the dark place beside the window up with a finger. Then tap it.",
  Large: "Tap List. Push the list up with a finger. Then tap the cross.",
  Jump: "Tap Jump. Tap the field, so that the keyboard is there. Then tap Go.",
} as const;
type Job = keyof typeof JOBS;
const boats = Array.from({ length: 40 }, (_, i) => `Boat ${i + 1}`);
/** How far the page has moved since the window opened. The keyboard may slide it, a finger may not. */
const page = () => Math.round(scrollY);
/** Where the app itself goes on the page when a person taps Go. It must stay there. */
const THERE = 300;

export function Dialogs() {
  const [seen, setSeen] = React.useState<Partial<Record<Job, { good: boolean; words: string }>>>({});
  const [open, setOpen] = React.useState<Job | null>(null);
  const [name, setName] = React.useState("");
  const from = React.useRef(0), through = React.useRef(0), list = React.useRef<HTMLDivElement>(null);
  const say = (job: Job, good: boolean, words: string) => setSeen((all) => ({ ...all, [job]: { good, words } }));
  const start = (job: Job) => { from.current = page(); through.current = 0; setOpen(job); };
  /** The words come when the window has gone and a press would have reached the page. */
  const end = (job: Job, done: () => [boolean, string]) => {
    const [good, words] = done();
    setOpen(null);
    setTimeout(() => {
      const moved = page() - from.current, pressed = through.current, left = document.querySelector("dialog");
      if (left) say(job, false, "It was closed, and it is STILL THERE.");
      else if (pressed) say(job, false, "The button under it was pressed too, and that is WRONG.");
      else if (job === "Jump") say(job, good && page() === THERE, good ? (page() === THERE ? words : `The app went to ${THERE}, and the page stands at ${page()}: that is WRONG.`) : words);
      else if (moved) say(job, false, `The page behind has moved by ${moved}, and that is WRONG.`);
      else say(job, good, words);
    }, 900);
  };
  // For the iOS check: what the last press was, in the page's own words.
  const [press, setPress] = React.useState("");
  React.useEffect(() => {
    const hear = (e: Event) => { const { clientX: x, clientY: y } = e as MouseEvent, on = `${e.type} at ${Math.round(x)},${Math.round(y)} on ${(e.target as Element).tagName ?? "the document"}`; setPress((all) => (e.type === "pointerdown" ? on : `${all}; ${on}`)); };
    const kinds = ["pointerdown", "pointerup", "pointercancel", "click"];
    for (const kind of kinds) window.addEventListener(kind, hear, true);
    return () => { for (const kind of kinds) window.removeEventListener(kind, hear, true); };
  }, []);
  const jobs = Object.keys(JOBS) as Job[], bad = jobs.filter((j) => seen[j]?.good === false), left = jobs.filter((j) => !seen[j]);
  const last = bad.length ? `Something did not work: ${bad.join(", ")}.` : left.length ? `Not finished. Still to do: ${left.join(", ")}.` : "Everything worked. You are done.";
  const over = bad.length > 0 || !left.length;
  React.useEffect(() => { if (over) fetch("./found", { method: "POST", body: `Dialog: ${last}\n${JSON.stringify(seen)}\n${navigator.userAgent}` }).catch(() => {}); }, [over]); // eslint-disable-line
  return (
    <main className="grid gap-3 p-4 text-small role-default">
      <h1 className="text-title role-strong">Dialogs to try</h1>
      {jobs.map((j) => <p key={j} className="overflow-hidden" style={{ height: 40 }}><b>{j}.</b> <span data-said={j}>{seen[j]?.words ?? JOBS[j]}</span></p>)}
      <p data-end className={`overflow-hidden ${over ? "role-strong" : "role-subtle"}`} style={{ height: 40 }}>{last}</p>
      <div className="flex justify-between">
        <Button variant="secondary" data-b="Rename" onClick={() => start("Field")}>Rename</Button>
        <Button variant="secondary" data-b="Look" onClick={() => start("Beside")}>Look</Button>
        <Button variant="secondary" data-b="List" onClick={() => start("Large")}>List</Button>
        <Button variant="secondary" data-b="Jump" onClick={() => start("Jump")}>Jump</Button>
      </div>
      <button data-b="Behind" className="corner-md border border-dashed border-border" style={{ height: 420 }} onClick={() => void through.current++}>The page behind</button>
      <p data-last className="overflow-hidden role-subtle" style={{ height: 40 }}>{press}</p>
      <div style={{ height: 1200 }} />

      <Dialog open={open === "Field"} onOpenChange={() => end("Field", () => [false, "It closed before Save, and that is WRONG."])}>
        <DialogContent data-b="Window">
          <DialogHeader><DialogTitle>Rename the boat</DialogTitle><DialogDescription>Every berth plan shows the new name.</DialogDescription></DialogHeader>
          <Input data-b="Name" aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <DialogFooter>
            <Button data-b="Save" onClick={() => end("Field", () => (name ? [true, `It worked: the name is ${name}.`] : [false, "Save came, and the field is EMPTY."]))}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "Jump"} onOpenChange={() => end("Jump", () => [false, "It closed before Go, and that is WRONG."])}>
        <DialogContent data-b="Window">
          <DialogHeader><DialogTitle>Go to a boat</DialogTitle><DialogDescription>The app moves the page and closes this.</DialogDescription></DialogHeader>
          <Input data-b="Boat" aria-label="Boat" />
          <DialogFooter><Button data-b="Go" onClick={() => { scrollTo(0, THERE); end("Jump", () => [true, `It worked: the page stands at ${THERE}, where the app went.`]); }}>Go</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "Beside"} onOpenChange={() => end("Beside", () => [true, "It worked: it closed, and the page did not move."])}>
        <DialogContent size="sm" data-b="Window"><DialogTitle>Berth 14</DialogTitle><p className="pt-2">Free from noon.</p></DialogContent>
      </Dialog>

      <Dialog open={open === "Large"} onOpenChange={() => end("Large", () => (list.current?.scrollTop ? [true, `It worked: the list moved by ${Math.round(list.current.scrollTop)}, the page did not.`] : [false, "The list did NOT move."]))}>
        <DialogContent size="lg" data-b="Window" closeLabel="Close the list">
          <DialogHeader><DialogTitle>Every boat of this week in the harbour</DialogTitle></DialogHeader>
          <DialogBody ref={list}>{boats.map((boat) => <p key={boat} data-b={boat} className="py-2">{boat}</p>)}</DialogBody>
          <DialogFooter><Button data-b="Foot" onClick={() => end("Large", () => [false, "Done was pressed, and the cross was asked for."])}>Done</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
