import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { Collapse } from "../src/components/collapse/collapse";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { Input, Select } from "../src/components/input/input";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../src/components/table/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../src/components/tooltip/tooltip";

// The page of dialog-body.spec.ts: a Dialog with a DialogBody.
export interface Case {
  size?: "sm" | "md" | "lg";
  /** Lines of text in the body at first. */
  lines?: number;
  header?: false;
  footer?: false;
  /** A form: around header, body and footer, or around the body alone. A `div` of the client's own, in the same two ways. */
  form?: "all" | "body";
  div?: "all" | "body";
  /** A field first and a field last in the body. */
  fields?: boolean;
  /** Panels in the body, at its end. */
  panels?: boolean;
  /** A heading that stays, and a table. */
  table?: boolean;
  rtl?: boolean;
  /** A popover at the start of the body, with a second dialog in it. */
  second?: boolean;
  strict?: boolean;
  /** A description of so many sentences, and a table with a head and so many rows, beside the body or in it. */
  harbour?: { sentences: number; rows: number; inside?: boolean };
  /** A message beside the body that goes when it is pressed. */
  message?: boolean;
  /** A table beside the body, between it and the header. */
  beside?: boolean;
  /** The body is in a step that is not shown, by a class of the client's. */
  step?: boolean;
  /** A popover that is the last thing in the body, in nothing of its own. */
  last?: boolean;
  /** Something wider than the body. */
  wide?: boolean;
  /** A field of many lines, higher than a low body, at the end of the body. */
  area?: boolean;
  /** Words that only a screen reader gets, at the end of the body. */
  unseen?: boolean;
  /** The dialog stays open when it is asked to close. */
  stays?: boolean;
}

function Panels() {
  return (
    <div>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="secondary">Popover</Button>
        </PopoverTrigger>
        <PopoverContent aria-label="In the popover">
          <p>Words in a popover, more than one line of them.</p>
        </PopoverContent>
      </Popover>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary">Menu</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {["One", "Two", "Three", "Four"].map((n) => (
            <DropdownMenuItem key={n}>{n}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Tooltip delayDuration={0}>
        <TooltipTrigger asChild>
          <Button variant="secondary">Hint</Button>
        </TooltipTrigger>
        <TooltipContent>A few words about it</TooltipContent>
      </Tooltip>
      <Select aria-label="Select">
        <option>One</option>
        <option>Two</option>
      </Select>
      <Combobox>
        <ComboboxInput aria-label="Combobox" />
        <ComboboxContent>
          {["Austria", "Belgium", "Brazil", "Denmark", "Finland"].map((n) => (
            <ComboboxItem key={n} value={n}>
              {n}
            </ComboboxItem>
          ))}
        </ComboboxContent>
      </Combobox>
    </div>
  );
}

const SENTENCES = [
  "Every call that is expected today, in order of arrival.",
  "A vessel that is late stays in its place in the list until the harbour office has heard from it.",
  "The times are the harbour's own, and the berth may still change.",
  "Ask the office before you send a crew.",
  "The office is open from six in the morning until the last vessel of the day is made fast.",
];
const row = (n: number) => <p key={n}>Line {n + 1} of the body</p>;

function Second() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="secondary">More</Button>
      </PopoverTrigger>
      <PopoverContent aria-label="More">
        <Dialog>
          <DialogTrigger>Inner</DialogTrigger>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Inner window</DialogTitle>
            <DialogBody>{Array.from({ length: 40 }, (_, n) => row(n))}</DialogBody>
          </DialogContent>
        </Dialog>
      </PopoverContent>
    </Popover>
  );
}

function Drawn({ size = "lg", lines = 3, header, footer, form, div, fields, panels, table, second, beside, step, last, wide, area, unseen, stays, harbour, message }: Case) {
  const [told, setTold] = React.useState(true);
  const [count, setCount] = React.useState(lines);
  const [open, setOpen] = React.useState(false);
  const [asked, setAsked] = React.useState(0);
  // Said from outside the window, as by data that arrives.
  React.useEffect(() => {
    const hear = (event: Event) => setCount((event as CustomEvent<number>).detail);
    window.addEventListener("lines", hear);
    return () => window.removeEventListener("lines", hear);
  }, []);
  const around = (where: "all" | "body", children: React.ReactNode) => {
    let out = children;
    if (div === where) out = <div data-client="">{out}</div>;
    if (form === where)
      out = (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setAsked((n) => n + 1);
          }}
        >
          {out}
        </form>
      );
    return out;
  };
  const calls = harbour && (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Vessel</TableHead>
          <TableHead>Berth</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: harbour.rows }, (_, n) => (
          <TableRow key={n}>
            <TableCell>Vessel {n + 1}</TableCell>
            <TableCell>Berth {n + 1}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
  const body = (
    <DialogBody>
      {harbour?.inside && calls}
      {fields && <Input aria-label="First" />}
      {second && <Second />}
      {table && (
        <>
          <h3 style={{ position: "sticky", top: 0, background: "var(--surface)" }}>Berths</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Berth</TableHead>
                <TableHead>Boat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 6 }, (_, n) => (
                <TableRow key={n}>
                  <TableCell>{n + 1}</TableCell>
                  <TableCell>Boat {n + 1}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
      {Array.from({ length: count }, (_, n) => row(n))}
      {panels && <Panels />}
      {fields && <Input aria-label="Last" />}
      {area && <textarea aria-label="Notes" style={{ display: "block", width: "100%", height: 300, flex: "none" }} />}
      {unseen && <span className="sr-only">For a screen reader</span>}
      {wide && <div style={{ width: 2000 }}>Wide</div>}
      {last && (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="secondary">More</Button>
          </PopoverTrigger>
          <PopoverContent aria-label="More">Words</PopoverContent>
        </Popover>
      )}
    </DialogBody>
  );
  return (
    <TooltipProvider>
      <div style={{ height: 2000 }}>
        <Dialog {...(stays && { open, onOpenChange: (next: boolean) => next && setOpen(true) })}>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent size={size} {...(!harbour && { "aria-describedby": undefined })}>
            {around(
              "all",
              <>
                {header !== false ? (
                  <DialogHeader>
                    <DialogTitle>Berth plan</DialogTitle>
                    {harbour && <DialogDescription>{SENTENCES.slice(0, harbour.sentences).join(" ")}</DialogDescription>}
                  </DialogHeader>
                ) : (
                  <DialogTitle className="sr-only">Berth plan</DialogTitle>
                )}
                {!harbour?.inside && calls}
                {beside && (
                  <Table>
                    <TableBody>
                      {["Berth", "Boat", "Depth"].map((n) => (
                        <TableRow key={n}>
                          <TableCell>{n}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
                {message && (
                  <Collapse open={told}>
                    <Button onClick={() => setTold(false)}>Understood</Button>
                  </Collapse>
                )}
                {step ? <div className="hidden">{body}</div> : around("body", body)}
                {footer !== false && (
                  <DialogFooter>
                    <Button type="button" variant="ghost">
                      Cancel
                    </Button>
                    <Button>Save</Button>
                  </DialogFooter>
                )}
              </>,
            )}
          </DialogContent>
        </Dialog>
        <output data-asked="">{asked}</output>
      </div>
    </TooltipProvider>
  );
}

export function draw(it: Case) {
  if (it.rtl) document.documentElement.dir = "rtl";
  const root = document.body.appendChild(document.createElement("div"));
  createRoot(root).render(it.strict ? <React.StrictMode><Drawn {...it} /></React.StrictMode> : <Drawn {...it} />);
}
