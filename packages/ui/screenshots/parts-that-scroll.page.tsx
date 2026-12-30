import * as React from "react";
import { createRoot } from "react-dom/client";
import { Markdown } from "../../plugin-markdown/src";
import { Button } from "../src/components/button/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { Input } from "../src/components/input/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../src/components/table/table";

// The page of parts-that-scroll.spec.ts: the parts that scroll by themselves, and a dialog whose field is not in sight.
export interface DialogCase {
  size?: "sm" | "md" | "lg";
  /** Lines of text before the field. */
  lines?: number;
  field?: "last" | "first" | "none";
  /** Buttons under the body. */
  footer?: false;
  /** A part of the caller's own that scrolls, in place of `DialogBody`. */
  own?: boolean;
  /** A part of the caller's own, 200 pixels high, in place of `DialogBody`: the field, 40 high, starts so far from its corner. */
  at?: { down?: number; along?: number };
  /** The field is a text box that is taller than the window. */
  tall?: boolean;
  /** A name of the body's own. */
  bodyLabel?: string;
  /** No body at all: everything stands in the window. */
  bare?: boolean;
  autoFocus?: boolean;
  /** Fields at the top that cannot take the focus: one switched off, one not drawn. */
  dead?: boolean;
  /** A wide box at the top that is a stop only to be scrolled, as a table's frame is. */
  stop?: boolean;
  rtl?: boolean;
}
export interface TableCase {
  /** How wide the box around the table is. */
  width?: number;
  name?: "caption" | "aria-label" | "aria-labelledby" | "title" | "both";
  /** A caption that is drawn anew, or gets an id of the app's own, when the page hears `later`. */
  later?: "drawn anew" | "an id of its own";
  rtl?: boolean;
}
export type Case = { dialog: DialogCase } | { tables: TableCase[] } | { markdown: { width: number; rtl?: boolean; codeLabel?: string; tableLabel?: string } };

const LINE = "A line about the berth plan, long enough to be read.";

function Lines({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <p key={i}>{LINE}</p>
      ))}
    </>
  );
}

function Drawn({ size = "md", lines = 40, field = "last", footer, own, at, tall, bodyLabel, bare, autoFocus, dead, stop, rtl }: DialogCase) {
  const input = tall ? <textarea aria-label="Note" className="w-full" style={{ height: 3000 }} /> : <Input aria-label="Note" autoFocus={autoFocus} />;
  const inside = (
    <>
      {stop && (
        <div tabIndex={0} data-8gn1-scroll-stop="">
          A wide table
        </div>
      )}
      {dead && <Input aria-label="Switched off" disabled />}
      {dead && <Input aria-label="Not drawn" className="hidden" />}
      {field === "first" && input}
      <Lines count={lines} />
      {field === "last" && input}
    </>
  );
  return (
    <div dir={rtl ? "rtl" : undefined}>
      <Dialog>
        <DialogTrigger asChild>
          <Button>Open</Button>
        </DialogTrigger>
        <DialogContent size={size} dir={rtl ? "rtl" : undefined}>
          <DialogHeader>
            <DialogTitle>Berth plan</DialogTitle>
            <DialogDescription>What is decided for the week.</DialogDescription>
          </DialogHeader>
          {at ? (
            <div style={{ height: 200, overflow: "auto" }}>
              <div style={{ height: 1000, width: 2000, paddingTop: at.down, paddingLeft: at.along }}>
                <textarea aria-label="Note" className="block w-24" style={{ height: 40 }} />
              </div>
            </div>
          ) : bare ? inside : own ? <div className="min-h-0 flex-1 overflow-y-auto p-2">{inside}</div> : <DialogBody aria-label={bodyLabel}>{inside}</DialogBody>}
          {footer !== false && (
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Cancel</Button>
              </DialogClose>
              <Button>Save</Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

const COLUMNS = ["Task", "Owner", "Started", "Due", "Hours"];

function OneTable({ width = 260, name, rtl, later, at }: TableCase & { at: number }) {
  const title = `Work of week ${at + 1}`;
  const [is, setIs] = React.useState(false);
  React.useEffect(() => {
    const hear = () => setIs(true);
    window.addEventListener("later", hear);
    return () => window.removeEventListener("later", hear);
  }, []);
  return (
    <div dir={rtl ? "rtl" : undefined} style={{ width }} className="mb-4" data-box="">
      {(name === "aria-labelledby" || name === "both") && <h2 id={`h${at}`}>{title}</h2>}
      <Table
        title={name === "title" ? title : undefined}
        aria-label={name === "aria-label" ? title : name === "both" ? "Not this one" : undefined}
        aria-labelledby={name === "aria-labelledby" || name === "both" ? `h${at}` : undefined}
      >
        {name === "caption" && (
          <caption key={is && later === "drawn anew" ? "b" : "a"} id={is && later === "an id of its own" ? "own" : undefined}>
            {title}
          </caption>
        )}
        <TableHeader>
          <TableRow>
            {COLUMNS.map((column) => (
              <TableHead key={column} className="whitespace-nowrap">
                {column}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            {["Redraw the harbour map", "Robin Stone", "3 March", "12 March", "6.0"].map((cell) => (
              <TableCell key={cell} className="whitespace-nowrap">
                {cell}
              </TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}

const TEXT = `Before the code.

\`\`\`
const theBerthPlanOfTheWeek = await harbour.plan({ week: 12, quays: ["north", "south"], tugs: 3 });
\`\`\`

| Task | Owner | Started | Due | Hours |
| --- | --- | --- | --- | --- |
| Redraw the harbour map | Robin Stone | 3 March | 12 March | 6.0 |
`;

export function draw(it: Case) {
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  if ("dialog" in it) return root.render(<Drawn {...it.dialog} />);
  if ("tables" in it)
    return root.render(
      <div className="p-4">
        <Button>Before</Button>
        {it.tables.map((table, at) => (
          <OneTable key={at} at={at} {...table} />
        ))}
      </div>,
    );
  const { width, rtl, codeLabel, tableLabel } = it.markdown;
  root.render(
    <div className="p-4" dir={rtl ? "rtl" : undefined}>
      <Button>Before</Button>
      <div style={{ width }} data-box="">
        <Markdown codeLabel={codeLabel} tableLabel={tableLabel}>
          {TEXT}
        </Markdown>
      </div>
    </div>,
  );
}
