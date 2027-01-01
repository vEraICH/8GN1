import * as React from "react";
import { createRoot, type Root } from "react-dom/client";
import { Banner } from "../src/components/banner/banner";
import { Button } from "../src/components/button/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../src/components/card/card";
import { ConfirmDialog } from "../src/components/confirm-dialog/confirm-dialog";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../src/components/dialog/dialog";
import { EmptyState } from "../src/components/empty-state/empty-state";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../src/components/hover-card/hover-card";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Table, TableBody, TableCell, TableRow } from "../src/components/table/table";

// The page of long-word.spec.ts.
export interface Case {
  what: "dialog" | "confirm" | "client" | "parts" | "popover" | "hover" | "notes" | "notes-row" | "lone";
  /** The words of the title, the description and the body. */
  words?: string;
  size?: "sm" | "md" | "lg";
  rtl?: boolean;
  /** A client's own class on the title. */
  titleClass?: string;
  /** Where the Banner and the EmptyState stand. */
  inside?: "card" | "dialog" | "table";
}

const WORD = "W".repeat(100);
const SENTENCE = "The harbour master approves every extraordinary arrangement before the afternoon";
const CELLS = ["Vessel", "Extraordinary arrangements", "Master", "Afternoon", "Berth", "Tonnage", "Destination"];

/** What a client puts in a body, which keeps its own way. */
function Client() {
  const table = (
    <table>
      <tbody>
        {[0, 1].map((row) => (
          <tr key={row}>
            {CELLS.map((cell) => (
              <td key={cell}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <>
      <div className="overflow-x-auto">{table}</div>
      {table}
      <pre className="overflow-x-auto">
        <code>const address = "{WORD}";</code>
      </pre>
      <input className="border" defaultValue={WORD} />
      <p className="truncate">{WORD}</p>
      {/* Plain words in a box that scrolls sideways inherit the rule, and wrap. One that must scroll says `whitespace-nowrap`. */}
      <div data-plain="" className="overflow-x-auto">{WORD}</div>
      <div data-plain="" className="overflow-x-auto whitespace-nowrap">{WORD}</div>
    </>
  );
}

const mark = (
  <svg viewBox="0 0 24 24" data-mark="">
    <circle cx="12" cy="12" r="9" />
  </svg>
);

/** A Banner with everything it can hold, and a full EmptyState, in a box 320 pixels wide. */
function Notes({ words, inside }: { words: string; inside?: Case["inside"] }) {
  const act = <Button size="sm">Act</Button>;
  const empty = <EmptyState data-box="empty" icon={mark} title={words} hint={words} action={act} />;
  const parts = (
    <div style={{ width: 320 }} data-around="">
      <Banner data-box="banner" title={words} action={act} onClose={() => {}}>
        {words}
      </Banner>
      {inside === "table" ? (
        <Table aria-label="Berths">
          <TableBody>
            <TableRow>
              <TableCell>{empty}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      ) : (
        empty
      )}
    </div>
  );
  if (inside === "card")
    return (
      <Card style={{ width: 354 }}>
        <CardContent>{parts}</CardContent>
      </Card>
    );
  if (inside === "dialog")
    return (
      <Dialog open>
        <DialogContent size="lg">
          <DialogTitle>Berths</DialogTitle>
          {parts}
        </DialogContent>
      </Dialog>
    );
  return parts;
}

function Drawn({ what, words = WORD, size, titleClass, inside }: Case) {
  if (what === "notes") return <Notes words={words} inside={inside} />;
  // Each part in a row of its own beside much text, which asks for nearly all the room.
  if (what === "notes-row")
    return (
      <div style={{ width: 320 }}>
        {[
          <Banner data-box="banner" title="Extraordinary">
            arrangements
          </Banner>,
          <EmptyState data-box="empty" title="Extraordinary" hint="arrangements" />,
          <Card data-box="card">
            <CardHeader>
              <CardDescription>Extraordinary</CardDescription>
            </CardHeader>
          </Card>,
        ].map((part, i) => (
          <div key={i} style={{ display: "flex" }}>
            {part}
            <p>
              {SENTENCE} {SENTENCE} {SENTENCE}
            </p>
          </div>
        ))}
      </div>
    );
  // A card with only a description, in a row: its smallest width is the description's longest word.
  if (what === "lone")
    return (
      <div style={{ width: 320, display: "flex" }}>
        <Card data-box="card">
          <CardHeader>
            <CardDescription>Extraordinary arrangements</CardDescription>
          </CardHeader>
        </Card>
        <p>
          {SENTENCE} {SENTENCE} {SENTENCE}
        </p>
      </div>
    );
  if (what === "confirm") return <ConfirmDialog open onOpenChange={() => {}} onConfirm={() => {}} title={words} description={words} confirmLabel="Delete" />;
  if (what === "popover")
    return (
      <Popover open>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent data-box="popover">
          <h3>{words}</h3>
        </PopoverContent>
      </Popover>
    );
  if (what === "hover")
    return (
      <HoverCard open>
        <HoverCardTrigger href="#a">Open</HoverCardTrigger>
        <HoverCardContent data-box="hover">
          <h3>{words}</h3>
        </HoverCardContent>
      </HoverCard>
    );
  if (what === "parts")
    return (
      <div style={{ width: 320 }}>
        <Card data-box="card">
          <CardHeader>
            <CardTitle>{words}</CardTitle>
            <CardDescription>{words}</CardDescription>
          </CardHeader>
        </Card>
        <EmptyState data-box="compact" compact title={words} />
        {/* In a row beside much text: an ordinary word of the title keeps its letters together. */}
        <div style={{ display: "flex" }}>
          <Card data-box="row">
            <CardHeader>
              <CardTitle>Extraordinary arrangements</CardTitle>
              <CardDescription>Extraordinary arrangements</CardDescription>
            </CardHeader>
          </Card>
          <EmptyState data-box="row-compact" compact title="Extraordinary arrangements" />
          <p>
            {SENTENCE} {SENTENCE} {SENTENCE}
          </p>
        </div>
      </div>
    );
  return (
    <Dialog open>
      <DialogContent size={size}>
        <DialogHeader>
          <DialogTitle className={titleClass}>{words}</DialogTitle>
          <DialogDescription>{words}</DialogDescription>
        </DialogHeader>
        <DialogBody>{what === "client" ? <Client /> : <p>{words}</p>}</DialogBody>
      </DialogContent>
    </Dialog>
  );
}

let root: Root | undefined;
export function draw(it: Case) {
  document.documentElement.dir = it.rtl ? "rtl" : "ltr";
  root?.unmount();
  root = createRoot(document.body.appendChild(document.createElement("div")));
  root.render(<Drawn {...it} />);
}
