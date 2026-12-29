// The page for a phone, for the toasts (`?show=toast`). Three things to do: press "Undo" on a toast over an open dialog, send
// a toast away with a finger, and open a pile. A person taps; the page says in words what happened, and ends with one line.
// The toasts stay a minute, because the simulator is sometimes ten seconds late. How long ours stay is asked in the tests.
import * as React from "react";
import { Asked } from "./toast-asked";
import { Button } from "../../packages/ui/src/components/button/button";
import { Dialog, DialogContent, DialogTitle } from "../../packages/ui/src/components/dialog/dialog";
import { Toast, ToastAction, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "../../packages/ui/src/components/toast/toast";

const JOBS = {
  Dialog: "Tap Open, then Move the boat. Tap Undo on the message. Then tap Done.",
  Swipe: "Tap Send one. Push the message to the right with a finger.",
  Pile: "Tap Send four. Tap the pile, not on a button. Then tap the empty place.",
} as const;
type Job = keyof typeof JOBS;
interface Sent { id: number; name: string; title: string; more?: string; variant?: "ok" | "danger"; undo?: boolean; open: boolean }
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const pileOpen = () => !!document.querySelector("[data-8gn1-toast-viewport] > ol[data-open]");

export const Toasts = () => (new URLSearchParams(location.search).has("asked") ? <Asked /> : <Tries />);

function Tries() {
  const [seen, setSeen] = React.useState<Partial<Record<Job, { good: boolean; words: string }>>>({});
  const [sent, setSent] = React.useState<Sent[]>([]), [dialog, setDialog] = React.useState(false);
  const last = React.useRef(0), undone = React.useRef(0), now = React.useRef({ dialog });
  React.useEffect(() => { now.current = { dialog }; });
  const say = (job: Job, good: boolean, words: string) => setSeen((all) => ({ ...all, [job]: { good: good && all[job]?.good !== false, words } }));
  const send = (...all: Omit<Sent, "id" | "open">[]) => setSent((before) => [...before.filter((one) => one.open), ...all.map((one) => ({ ...one, id: ++last.current, open: true }))]);
  const undo = async () => {
    const n = ++undone.current;
    await wait(700);
    if (n !== undone.current) return;
    say("Dialog", n === 1 && now.current.dialog, n > 1 ? `Undo came ${n} times, and that is WRONG.` : now.current.dialog ? "It worked: Undo came once, and the dialog is still open." : "Undo came, and the dialog CLOSED.");
  };
  const gone = (one: Sent) => {
    setSent((all) => all.map((other) => (other.id === one.id ? { ...other, open: false } : other)));
    if (one.name === "Single") say("Swipe", true, "It worked: the message is gone.");
  };
  // The page looks by itself whether the pile opened and closed again.
  React.useEffect(() => {
    let was = false;
    const look = setInterval(() => {
      const is = pileOpen();
      if (is && !was) say("Pile", true, "It is open. Now tap the empty place.");
      if (!is && was) say("Pile", true, "It worked: it opened, and it closed again.");
      was = is;
    }, 100);
    return () => clearInterval(look);
  }, []);
  const jobs = Object.keys(JOBS) as Job[], bad = jobs.filter((j) => seen[j]?.good === false), left = jobs.filter((j) => !seen[j]?.words.startsWith("It worked"));
  const end = bad.length ? `Something did not work: ${bad.join(", ")}.` : left.length ? `Not finished. Still to do: ${left.join(", ")}.` : "Everything worked. You are done.";
  const over = bad.length > 0 || !left.length;
  React.useEffect(() => { if (over) fetch("./found", { method: "POST", body: `Toast: ${end}\n${JSON.stringify(seen)}\n${navigator.userAgent}` }).catch(() => {}); }, [over]); // eslint-disable-line
  return (
    <ToastProvider duration={60_000}>
      <main className="grid gap-3 p-4 text-small role-default">
        <h1 className="text-title role-strong">Messages to try</h1>
        {jobs.map((j) => <p key={j} className="overflow-hidden" style={{ height: 40 }}><b>{j}.</b> <span data-said={j}>{seen[j]?.words ?? JOBS[j]}</span></p>)}
        <p data-end className={`overflow-hidden ${over ? "role-strong" : "role-subtle"}`} style={{ height: 40 }}>{end}</p>
        <div data-empty className="corner-md border border-dashed border-border p-4 text-center role-subtle">The empty place</div>
        <div className="flex justify-between">
          <Button variant="secondary" data-b="Open" onClick={() => setDialog(true)}>Open</Button>
          <Button variant="secondary" data-b="Send one" onClick={() => send({ name: "Single", title: "Harbour list copied", undo: true })}>Send one</Button>
          <Button variant="secondary" data-b="Send four" onClick={() => send(
            { name: "First", title: "Harbour list exported", more: "The file is in your downloads. It holds every boat of this week, with its berth and its length." },
            { name: "Failure", title: "Could not save the tide table", variant: "danger" },
            { name: "Second", title: "Berth 7 is free again" },
            { name: "Third", title: "Boat moved to berth 14", variant: "ok", undo: true })}>Send four</Button>
        </div>
        <Dialog open={dialog} onOpenChange={setDialog}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Berth 14</DialogTitle>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="secondary" data-b="Move the boat" onClick={() => send({ name: "Moved", title: "Boat moved to berth 14", variant: "ok", undo: true })}>Move the boat</Button>
              <Button data-b="Done" onClick={() => setDialog(false)}>Done</Button>
            </div>
          </DialogContent>
        </Dialog>
        <div style={{ height: 420 }} />
      </main>
      {sent.map((one) => (
        <Toast key={one.id} variant={one.variant} data-b={one.name} open={one.open} onOpenChange={() => gone(one)}>
          <ToastTitle>{one.title}</ToastTitle>
          {one.more ? <ToastDescription>{one.more}</ToastDescription> : null}
          {one.undo ? <ToastAction altText="Undo" data-b={`Undo ${one.name}`} onClick={one.name === "Moved" ? undo : one.name === "Single" ? () => say("Swipe", false, "The finger pressed Undo, and that is WRONG.") : undefined}>Undo</ToastAction> : null}
          <ToastClose asChild>
            <Button variant="ghost" size="sm" iconOnly aria-label="Dismiss" data-b={`Dismiss ${one.name}`}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </Button>
          </ToastClose>
        </Toast>
      ))}
      <ToastViewport />
    </ToastProvider>
  );
}
