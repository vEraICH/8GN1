// The page for a real phone: what to do, and what the page saw. It tells only the computer that serves it.
import * as React from "react";
import { check } from "./check";

type Any = any; // eslint-disable-line
export function Phone({ Filters, kits }: { Filters: Any; kits: Record<string, Any> }) {
  const [log, setLog] = React.useState<string[]>([]);
  const can = [["popover", "popover" in HTMLElement.prototype], ["anchor positioning", CSS.supports("position-area: bottom")], ["closing movement", CSS.supports("transition-behavior: allow-discrete")]] as const;
  const [found, setFound] = React.useState<string[] | null>(null);
  const run = async () => {
    setFound(["Checking. This takes about half a minute."]);
    const lines = await check().catch((e) => [`FAILED: ${e}`]);
    setFound(lines);
    fetch("./found", { method: "POST", body: lines.join("\n") }).catch(() => {});
  };
  React.useEffect(() => { if (new URLSearchParams(location.search).has("check")) run(); }, []);
  const say = (name: string) => (open: boolean) => setLog((l) => [`${name}: ${open ? "opened" : "closed"}`, ...l].slice(0, 12));
  return (
    <main className="grid gap-4 p-4 text-sm text-foreground">
      <h1 className="text-title">A popover, twice</h1>
      <button type="button" className="rounded-md border border-border-strong p-3 text-left font-medium" onClick={run}>First press here: the page checks itself</button>
      {found && <pre className="text-xs whitespace-pre-wrap">{found.join("\n")}</pre>}
      <p>Then with your own finger:</p>
      <ol className="grid list-decimal gap-1 pl-5">
        <li>Press each button below. Does the panel stand beside its button, all of it on the screen?</li>
        <li>With a panel open, tap an empty place. It must close.</li>
        <li>With a panel open, scroll the page. The panel must follow its button and stay open.</li>
        <li>Press the button twice. The second press must close it.</li>
        <li>With VoiceOver on, open a panel. What is said? Where does the focus go?</li>
      </ol>
      {Object.entries(kits).map(([name, kit]) => (
        <section key={name} className="grid gap-2 rounded-lg border border-border p-3">
          <h2 className="font-medium">{name === "today" ? "Today, on Radix" : "Trial, on the browser"}</h2>
          <div className="flex justify-between">
            {["start", "center", "end"].map((align) => <FiltersWithLog key={align} Filters={Filters} kit={kit} align={align} say={say(`${name}, ${align}`)} />)}
          </div>
        </section>
      ))}
      <div data-empty className="rounded-lg border border-dashed border-border p-6 text-center text-foreground-2">An empty place to tap</div>
      <div className="grid gap-1 text-xs text-foreground-2">
        {can.map(([n, yes]) => <span key={n}>This browser has {n}: {yes ? "yes" : "no"}</span>)}
        <span>{navigator.userAgent}</span>
        {log.map((l, i) => <span key={i}>{l}</span>)}
      </div>
      <div style={{ height: 900 }} />
    </main>
  );
}
function FiltersWithLog({ Filters, kit, align, say }: Any) {
  const [open, setOpen] = React.useState(false);
  return <Filters kit={kit} align={align} name={align} open={open} onOpenChange={(o: boolean) => { setOpen(o); say(o); }} />;
}
