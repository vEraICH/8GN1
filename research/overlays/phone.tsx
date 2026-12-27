// The page for a real phone. A person taps; the page says in words what happened, and ends with one line.
// It never checks itself: that is `?check`, for Safari on a Mac, and too much for a phone.
import * as React from "react";

type Any = any; // eslint-disable-line
const SPOTS = [["Left", "start"], ["Middle", "center"], ["Right", "end"]] as const;
type Spot = (typeof SPOTS)[number][0];
interface Seen { opened?: string; closed?: string; wrong?: string[] }

/** What is wrong with the panel's place, in words. Nothing when it stands right. */
function misplaced(panel: HTMLElement, button: HTMLElement, align: string) {
  const p = panel.getBoundingClientRect(), b = button.getBoundingClientRect(), W = document.documentElement.clientWidth, H = window.innerHeight;
  if (p.left < -1 || p.top < -1 || p.right > W + 1 || p.bottom > H + 1) return "part of it is off the screen";
  if (Math.min(Math.abs(p.top - b.bottom), Math.abs(b.top - p.bottom)) > 6) return "it is not beside its button";
  const at = align === "start" ? b.left : align === "end" ? b.right - p.width : (b.left + b.right - p.width) / 2;
  if (Math.abs(p.left - Math.max(0, Math.min(at, W - p.width))) > 2) return "it is not in line with its button";
}

export function Phone({ Filters, kit }: { Filters: Any; kit: Any }) {
  const [seen, setSeen] = React.useState<Partial<Record<Spot, Seen>>>({});
  const [last, setLast] = React.useState("Ready. Tap the button Left.");
  const spot = React.useRef<Partial<Record<Spot, HTMLElement | null>>>({});
  const note = (name: Spot, words: string, change: (s: Seen) => Seen) => { setLast(`${name}: ${words}`); setSeen((all) => ({ ...all, [name]: change(all[name] ?? {}) })); };

  React.useEffect(() => {
    const buttonOf = (name: Spot) => spot.current[name]!.querySelector<HTMLElement>("[aria-haspopup]")!;
    const panelOf = (name: Spot) => { const p = document.getElementById(buttonOf(name).getAttribute("aria-controls") ?? ""); return p && p.getBoundingClientRect().width ? p : null; };
    let from: { target: Node; open: Spot | undefined } | null = null;
    const down = (e: PointerEvent) => { from = { target: e.target as Node, open: SPOTS.map(([n]) => n).find(panelOf) }; };
    const cancel = () => { from = null; }; // The finger scrolled the page. That is not a tap.
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const up = async (e: PointerEvent) => {
      if (!from) return;
      const { target, open } = from;
      from = null;
      const pressed = SPOTS.find(([n]) => buttonOf(n).contains(target));
      const inside = open && panelOf(open)?.contains(target);
      // The page looks for itself, so that a panel that never comes is said too. It gives it 4 seconds, and says when it was slow.
      const until = async (ok: () => boolean) => { while (!ok() && performance.now() - e.timeStamp < 4000) await wait(50); const s = (performance.now() - e.timeStamp) / 1000; return s > 1 ? ` after ${s.toFixed(1)} seconds` : ""; };
      if (open && !inside) {
        const late = await until(() => !panelOf(open));
        if (panelOf(open)) note(open, "you tapped outside, and it did NOT close.", (s) => ({ ...s, wrong: [...(s.wrong ?? []), "a tap outside did not close it"] }));
        else if (pressed?.[0] === open) note(open, "closed by its own button. Now open it again and tap outside.", (s) => s);
        else note(open, `closed by a tap outside${late}.`, (s) => ({ ...s, closed: `closed by a tap outside${late}` }));
      }
      if (inside) { await wait(400); if (!panelOf(open)) note(open, "closed by Apply. Now open it again and tap outside.", (s) => s); }
      if (!pressed || pressed[0] === open) return;
      const [name, align] = pressed, late = await until(() => Boolean(panelOf(name)));
      await wait(400); // The opening movement.
      const panel = panelOf(name);
      if (!panel) return note(name, "you tapped, and NOTHING opened.", (s) => ({ ...s, wrong: [...(s.wrong ?? []), "a tap opened nothing"] }));
      const bad = misplaced(panel, buttonOf(name), align);
      note(name, bad ? `opened, but ${bad}.` : `opened${late}, in the right place. Now tap the empty place.`, (s) => (bad ? { ...s, wrong: [...(s.wrong ?? []), bad] } : { ...s, opened: `opened${late}` }));
    };
    const away = () => setLast("Loading again. Wait for the word Ready.");
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", cancel, true);
    window.addEventListener("pagehide", away);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", cancel, true);
      window.removeEventListener("pagehide", away);
    };
  }, []);

  const wrong = SPOTS.flatMap(([n]) => [...new Set(seen[n]?.wrong)].map((w) => `${n}: ${w}`));
  const left = SPOTS.filter(([n]) => !seen[n]?.opened || !seen[n]?.closed).map(([n]) => n);
  const end = wrong.length ? `Something did not work. ${wrong.join(". ")}.` : left.length ? `Not finished. Still to do: ${left.join(", ")}.` : `Everything worked${SPOTS.some(([n]) => / after /.test(`${seen[n]?.opened}${seen[n]?.closed}`)) ? ", but not at once. Please say so" : ""}. You are done.`;
  const done = wrong.length > 0 || left.length === 0;
  React.useEffect(() => { if (done) fetch("./found", { method: "POST", body: `${end}\n${navigator.userAgent}` }).catch(() => {}); }, [done, end]);
  return (
    <main className="grid gap-3 p-4 text-sm text-foreground">
      <h1 className="text-title">Three buttons to tap</h1>
      <p>Tap a button: a panel opens. Tap the empty place: it closes. Do this for all three.</p>
      {/* Every line that changes has a fixed height: a page that moves under an open panel would spoil the test. */}
      <p data-last role="status" className="overflow-hidden rounded-md border border-border-strong px-3 py-2 font-medium" style={{ height: 60 }}>{last}</p>
      <ul className="grid gap-1 text-foreground-2">
        {SPOTS.map(([n]) => <li key={n} data-row={n} className="truncate">{n}: {seen[n]?.wrong ? "something is wrong, see below" : [seen[n]?.opened, seen[n]?.closed].filter(Boolean).join(", ") || "not tapped yet"}</li>)}
      </ul>
      <p data-end className="overflow-hidden font-medium" style={{ height: 60 }}>{end}</p>
      {/* Above the buttons: the panels open downwards, and must never lie on it. */}
      <div data-empty className="rounded-lg border border-dashed border-border p-4 text-center text-foreground-2">The empty place</div>
      <div className="flex justify-between">
        {SPOTS.map(([n, align]) => <span key={n} data-spot={n} ref={(e) => { spot.current[n] = e; }}><Filters kit={kit} align={align} name={n} /></span>)}
      </div>
      <div style={{ height: 260 }} />
    </main>
  );
}
