// The same panel twice: `?of=today` is our Popover. `?of=native` is the trial it was made from. `at` puts the trigger somewhere
// on the screen, `case` puts it inside something. Without `of` it is the page for a phone
// (the trial, or with `?kit=package` the Popover of the package, or with `?show=hover` the hover card and the tooltip, `?show=find` the Combobox, `?show=menu` the menu, `?show=toast` the toasts, `?show=dialog` the dialog, `?show=section` a section of the folded navigation, `?show=top` the shell's top frame, `?show=drawer` the shell's drawer, `?show=editor` the Markdown editor, `?show=pass` the scenes of the iPhone pass),
// and with `?check` the page checks itself.
import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../../packages/ui/src/components/button/button";
import { Checkbox } from "../../packages/ui/src/components/input/input";
import { Density } from "../../packages/ui/src/components/density/density";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../../packages/ui/src/components/dialog/dialog";
import * as today from "../../packages/ui/src/components/popover/popover";
import * as native from "./popover";
import { Dialogs } from "./dialog";
import { Editor } from "./editor";
import { Phone } from "./phone";
import { Drawer } from "./drawer";
import { Find } from "./find";
import { Menu } from "./menu";
import { Rest } from "./rest";
import { Section } from "./section";
import { TopFrame } from "./topframe";
import { Pass } from "./pass";
import { Toasts } from "./toast";
import "./page.css";

const q = new URLSearchParams(location.search);
type Kit = typeof native;
export const kits = { today: today as unknown as Kit, native };

/** The content of our own sample, `basic`. */
export function Filters({ kit, align = "start", side, name = "Filters", ...root }: { kit: Kit; align?: "start" | "center" | "end"; side?: "top" | "right" | "bottom" | "left"; name?: string } & Partial<React.ComponentProps<Kit["Popover"]>>) {
  const { Popover, PopoverTrigger, PopoverContent, PopoverClose } = kit;
  return (
    <Popover {...root}>
      <PopoverTrigger asChild><Button variant="secondary">{name}</Button></PopoverTrigger>
      <PopoverContent side={side} align={align} className={`${q.has("wide") ? "w-80" : "w-56"} p-3`} data-panel="">
        <div className="mb-2 text-xs font-medium text-foreground-2">Show</div>
        <div className="flex flex-col gap-2 text-sm text-foreground">
          {["Open", "In review", "Done"].map((t, i) => <label key={t} className="flex items-center gap-2"><Checkbox defaultChecked={i < 2} /> {t}</label>)}
        </div>
        <div className="mt-3 flex justify-end"><PopoverClose asChild><Button size="sm">Apply</Button></PopoverClose></div>
      </PopoverContent>
    </Popover>
  );
}

function Case({ kit }: { kit: Kit }) {
  const at = q.get("at"), align = (q.get("align") ?? "start") as "start", side = (q.get("side") ?? "bottom") as "bottom";
  const [pressed, setPressed] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const it = <Filters kit={kit} align={align} side={side} />;
  if (at) {
    const [v, h] = at.split("-");
    return <div style={{ position: "fixed", ...(v === "top" ? { top: 8 } : v === "bottom" ? { bottom: 8 } : { top: Math.round(innerHeight * 0.45) }), ...(h === "left" ? { left: 8 } : h === "right" ? { right: 8 } : { left: Math.round(innerWidth * 0.45) }) }}>{it}</div>;
  }
  switch (q.get("case")) {
    case "density": return <Density value="compact"><div className="p-4">{it}</div></Density>;
    case "dialog": return <Dialog><DialogTrigger asChild><Button>Open the dialog</Button></DialogTrigger><DialogContent aria-describedby={undefined}><DialogTitle>A dialog</DialogTitle><div className="flex gap-2 py-4">{it}<input aria-label="Berth" className="ml-auto w-24 border" /></div></DialogContent></Dialog>;
    case "native-dialog": return <><dialog ref={(d) => { if (d && !d.open) d.showModal(); }} className="m-auto rounded-lg p-6" style={{ width: 420, height: 320 }}>{it}</dialog>
      <div ref={(t) => { if (t && "popover" in t && !t.matches(":popover-open")) t.showPopover(); }} {...{ popover: "manual" }} style={{ position: "fixed", inset: "auto 8px 8px auto" }}><button data-toast onClick={() => setPressed((n) => n + 1)}>Undo {pressed}</button></div></>;
    case "scroll": return <div style={{ height: 3000, paddingTop: 300, paddingLeft: 40 }}>{it}</div>;
    case "clipped": return <div style={{ overflow: "hidden", height: 60, transform: "translateX(0)" }} className="p-4">{it}</div>;
    case "controlled": return <div className="flex gap-2 p-4"><Button onClick={() => setOpen(true)}>From outside</Button><Filters kit={kit} open={open} onOpenChange={setOpen} /><span data-state-text>{String(open)}</span></div>;
    case "refuses": return <div className="p-4"><Filters kit={kit} open={true} onOpenChange={() => setPressed((n) => n + 1)} /><span data-pressed>{pressed}</span></div>;
    default: return (
      <div className="p-4">
        <Button variant="ghost" data-before="">Before</Button> {it} <Button variant="ghost" data-after="" onClick={() => setPressed((n) => n + 1)}>After</Button>
        <span data-pressed>{pressed}</span>
        <p style={{ marginTop: 400 }} data-empty>Nothing to press here</p>
      </div>
    );
  }
}

const theme = q.get("theme");
if (theme) document.documentElement.dataset.theme = theme;
const of = q.get("of") as keyof typeof kits | null;
const root = document.getElementById("root")!;
if (q.has("check")) import("./check").then(async ({ check }) => { // For Safari on a Mac. It loads the page more than a hundred times: never on a phone.
  root.textContent = "Checking. This takes about half a minute.";
  const lines = await check().catch((e) => [`FAILED: ${e}`]);
  root.innerText = lines.join("\n");
  await fetch("./found", { method: "POST", body: lines.join("\n") });
});
else createRoot(root).render(<div data-ready>{of ? <Case kit={kits[of]} /> : q.get("show") === "hover" ? <Rest /> : q.get("show") === "menu" ? <Menu /> : q.get("show") === "toast" ? <Toasts /> : q.get("show") === "dialog" ? <Dialogs /> : q.get("show") === "section" ? <Section /> : q.get("show") === "top" ? <TopFrame /> : q.get("show") === "drawer" ? <Drawer /> : q.get("show") === "editor" ? <Editor /> : q.get("show") === "pass" ? <Pass scene={q.get("scene")!} /> : q.get("show") === "find" ? <Find inside={q.get("in")} /> : <Phone Filters={Filters} kit={q.get("kit") === "package" ? kits.today : native} />}</div>);
