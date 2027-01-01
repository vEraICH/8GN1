import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import { ConfirmDialog } from "../src/components/confirm-dialog/confirm-dialog";
import { DateField } from "../src/components/date-field/date-field";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { Input } from "../src/components/input/input";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { TooltipProvider } from "../src/components/tooltip/tooltip";
import { Shell, ShellBar, ShellMain, ShellNav, ShellNavGroup, ShellNavItem } from "../src/components/shell/shell";

// The page of dialog-focus.spec.ts.
export interface Case {
  /** Where the things stand: in a dialog, in a dialog in a dialog, in a popover in a dialog, in a popover on the page. */
  where?: "dialog" | "inner" | "popover-in-dialog" | "popover" | "drawer";
  /** The dialog is a `form` around everything. */
  strict?: boolean;
  /** All of it in a `DialogBody`, which scrolls. */
  body?: boolean;
  /** How long the app waits before it shows the next step. */
  late?: number;
}

/** A client's own field, in a shadow root. The element itself has no box. */
class OwnField extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = '<style>:host { display: contents }</style><input aria-label="Own field" />';
  }
}
if (!customElements.get("own-field")) customElements.define("own-field", OwnField);

/** Fields that have the focus and no box that the page could ask for, and words that change beside them. */
function NoBox() {
  const [count, setCount] = React.useState(0);
  React.useEffect(() => {
    const tick = () => setCount((n) => n + 1);
    window.addEventListener("tick", tick);
    return () => window.removeEventListener("tick", tick);
  }, []);
  return (
    <div title={`Changed ${count} times`}>
      {React.createElement("own-field")}
      <canvas width="20" height="20">
        <button type="button">In the canvas</button>
      </canvas>
    </div>
  );
}

/** A list whose rows take themselves away. */
function Rows() {
  const [rows, setRows] = React.useState([1, 2, 3]);
  const gone = (n: number) => setRows((all) => all.filter((it) => it !== n));
  return (
    <ul>
      {rows.map((n) => (
        <li key={n}>
          <Button size="sm" variant="ghost" onClick={() => gone(n)}>
            Delete row {n}
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** A row that asks first. Its opener has gone when the question closes. */
function Asked() {
  const [rows, setRows] = React.useState([1, 2]);
  const [asks, setAsks] = React.useState<number>();
  return (
    <>
      {rows.map((n) => (
        <Button key={n} size="sm" variant="ghost" onClick={() => setAsks(n)}>
          Remove {n}
        </Button>
      ))}
      <ConfirmDialog
        open={asks !== undefined}
        onOpenChange={() => setAsks(undefined)}
        title="Remove it?"
        description="It cannot come back."
        confirmLabel="Yes"
        onConfirm={() => {
          setRows((all) => all.filter((it) => it !== asks));
          setAsks(undefined);
        }}
      />
    </>
  );
}

/** A question that is asked while its request is out: both of its buttons are off. */
function Sending() {
  const [asks, setAsks] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  return (
    <>
      <Button onClick={() => setAsks(true)}>Send it</Button>
      <ConfirmDialog open={asks} onOpenChange={setAsks} busy={busy} title="Send it?" description="Now." confirmLabel="Send now" onConfirm={() => setBusy(true)} />
    </>
  );
}

/** A button that goes before radios of one name, of which the second is chosen. */
function Radios() {
  const [there, setThere] = React.useState(true);
  return (
    <div>
      {there && <Button onClick={() => setThere(false)}>Take the choice away</Button>}
      <label>
        <input type="radio" name="tide" /> High
      </label>
      <label>
        <input type="radio" name="tide" defaultChecked /> Low
      </label>
    </div>
  );
}

/** A step that is replaced by the next one, whose first field the app focuses. */
function Steps({ late }: { late?: number }) {
  const [step, setStep] = React.useState(1);
  const field = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (step === 2) field.current!.focus();
  }, [step]);
  return step === 1 ? (
    <div>
      <Button onClick={() => (late === undefined ? setStep(2) : setTimeout(() => setStep(2), late))}>Next step</Button>
    </div>
  ) : (
    <div>
      <Input aria-label="Before the first" />
      <Input ref={field} aria-label="First of step two" />
    </div>
  );
}

/** Buttons that are switched off, hidden or made inert while they have the focus. */
function Off() {
  const [off, setOff] = React.useState<string>();
  React.useEffect(() => {
    const again = () => setOff(undefined);
    window.addEventListener("again", again);
    return () => window.removeEventListener("again", again);
  }, []);
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => setOff("save")} disabled={off === "save"}>
        Save it
      </Button>
      <Button onClick={() => setOff("hide")} hidden={off === "hide"}>
        Hide me
      </Button>
      <Button onClick={() => setOff("class")} className={off === "class" ? "hidden" : ""}>
        Hide me by class
      </Button>
      <span className={off === "unseen" ? "invisible" : ""}>
        <Button onClick={() => setOff("unseen")}>Unsee me</Button>
      </span>
      <fieldset disabled={off === "set"}>
        <Button onClick={() => setOff("set")}>Lock the set</Button>
      </fieldset>
      <div {...(off === "inert" && { inert: true })}>
        <Button onClick={() => setOff("inert")}>Make inert</Button>
      </div>
      <Input aria-label="Field to switch off" disabled={off === "field"} onKeyDown={(event) => event.key === "Enter" && setOff("field")} />
    </div>
  );
}

function Menu({ name = "Actions" }: { name?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary">{name}</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Rename</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Things({ late }: { late?: number }) {
  return (
    <>
      <p>Empty place</p>
      <Rows />
      <Asked />
      <Sending />
      <Radios />
      <Steps late={late} />
      <Off />
      <NoBox />
      <div className="flex flex-wrap gap-2">
        <Menu />
        <Combobox>
          <ComboboxInput aria-label="Vessel" />
          <ComboboxContent>
            <ComboboxItem value="a">Aurora</ComboboxItem>
          </ComboboxContent>
        </Combobox>
        <DateField label="Day" value="" onValueChange={() => {}} />
      </div>
      <div tabIndex={0} role="group" aria-label="A card">
        <p>Words of the card</p>
      </div>
      <Button variant="ghost">After all</Button>
    </>
  );
}

function InPopover({ children }: { children: React.ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="secondary">Panel</Button>
      </PopoverTrigger>
      <PopoverContent aria-label="In the panel" className="flex w-80 flex-col gap-2 p-3">
        {children}
      </PopoverContent>
    </Popover>
  );
}

function Window({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>{name}</Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{name} window</DialogTitle>
        </DialogHeader>
        {children}
        <DialogFooter>
          <Button variant="ghost">Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Drawn({ where = "dialog", late, body }: Case) {
  if (where === "drawer")
    return (
      <TooltipProvider>
      <Shell>
        <ShellNav label="Main">
          <ShellNavGroup label="Harbour">
            <Rows />
            <Menu />
            <ShellNavItem href="#tides">Tides</ShellNavItem>
          </ShellNavGroup>
        </ShellNav>
        <ShellBar />
        <ShellMain>Page</ShellMain>
      </Shell>
      </TooltipProvider>
    );
  const things = body ? (
    <DialogBody>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="secondary">Filters</Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Filters">Words</PopoverContent>
      </Popover>
      <Things late={late} />
    </DialogBody>
  ) : (
    <Things late={late} />
  );
  return (
    <div className="p-2">
      {where === "popover" ? (
        <InPopover>{things}</InPopover>
      ) : (
        <Window name="Open">
          {where === "dialog" ? things : where === "inner" ? <Window name="Inner">{things}</Window> : <InPopover>{things}</InPopover>}
        </Window>
      )}
      <p>Beside it all</p>
    </div>
  );
}

export function draw(it: Case) {
  const root = document.body.appendChild(document.createElement("div"));
  createRoot(root).render(it.strict === false ? <Drawn {...it} /> : <React.StrictMode><Drawn {...it} /></React.StrictMode>);
}
