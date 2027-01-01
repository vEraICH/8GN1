import * as React from "react";
import { createRoot } from "react-dom/client";
import { MarkdownEditor } from "../../plugin-markdown/src";
import { Breadcrumbs } from "../src/components/breadcrumbs/breadcrumbs";
import { Button } from "../src/components/button/button";
import { Card } from "../src/components/card/card";
import { Collapse } from "../src/components/collapse/collapse";
import { Dialog, DialogBody, DialogContent, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { Input } from "../src/components/input/input";
import { Link } from "../src/components/link/link";
import { Table, TableBody, TableCell, TableRow } from "../src/components/table/table";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemIndicator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSwitchItem,
  DropdownMenuTrigger,
} from "../src/components/dropdown-menu/dropdown-menu";

// The page of focus-ring.spec.ts: a menu and a Combobox's list, where the keyboard and the pointer each mark a place,
// and parts that stand at an edge.
const none = () => {};
const FRUIT = ["Apple", "Banana", "Cherry", "Date", "Elder"];

/** Parts at an edge that might cut their ring: each at the very start and end of what holds it. */
const EDGES = (
  <div className="flex w-full max-w-md flex-col gap-4 bg-background p-4">
    <Collapse open>
      <Button variant="secondary">First in it</Button>
      <Input aria-label="In a section that closes" />
      <Link href="#a">Last in it</Link>
    </Collapse>
    <Card>
      <Button variant="secondary">In a card</Button>
    </Card>
    <Table aria-label="Boats">
      <TableBody>
        <TableRow>
          <TableCell><Link href="#b">Aurora</Link></TableCell>
          <TableCell className="text-end"><Button size="sm" variant="secondary">Move</Button></TableCell>
        </TableRow>
      </TableBody>
    </Table>
    <div className="w-56">
      <Breadcrumbs items={[{ label: "Harbour of the north", href: "#c" }, { label: "Berths along the quay", href: "#d" }, { label: "Berth 12" }]} />
    </div>
    <Combobox multiple defaultValue={["Apple", "Banana", "Cherry", "Date", "Elder"]}>
      <ComboboxInput aria-label="Cargo" size="sm" />
      <ComboboxContent>
        {FRUIT.map((name) => (
          <ComboboxItem key={name} value={name}>
            {name}
          </ComboboxItem>
        ))}
      </ComboboxContent>
    </Combobox>
    <MarkdownEditor aria-label="Log" value="Calm." onValueChange={none} />
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">Window</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Berth plan</DialogTitle>
        <DialogBody>
          <Input aria-label="First" />
          {Array.from({ length: 40 }, (_, i) => (
            <p key={i}>Line {i + 1}</p>
          ))}
          <Button variant="secondary">Last</Button>
        </DialogBody>
      </DialogContent>
    </Dialog>
  </div>
);

/** A section that is opened with a field in it that takes the focus, and something wider than it. */
function Opens() {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="w-72 p-4">
      <Button onClick={() => setOpen(!open)}>Notes</Button>
      <Collapse open={open}>
        <Input aria-label="Note" autoFocus />
        <div style={{ height: 320, width: 1400 }} />
      </Collapse>
    </div>
  );
}

/** A menu, or a Combobox with one chosen. */
function Lists({ what }: { what: "menu" | "list" }) {
  return (
    <div className="flex w-64 flex-col items-start gap-4 bg-background p-4">
      {what === "menu" ? (
        <DropdownMenu>
          <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem>Edit</DropdownMenuItem>
            <DropdownMenuItem>Copy</DropdownMenuItem>
            <DropdownMenuItem disabled>Move</DropdownMenuItem>
            <DropdownMenuRadioGroup value="name">
              <DropdownMenuRadioItem value="name">
                Name <DropdownMenuItemIndicator>✓</DropdownMenuItemIndicator>
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSwitchItem checked onCheckedChange={none}>
              Wrap
            </DropdownMenuSwitchItem>
            <DropdownMenuItem variant="destructive">Remove</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Combobox defaultValue="Cherry">
          <ComboboxInput aria-label="Fruit" />
          <ComboboxContent>
            {FRUIT.map((name) => (
              <ComboboxItem key={name} value={name} disabled={name === "Banana"}>
                {name}
              </ComboboxItem>
            ))}
          </ComboboxContent>
        </Combobox>
      )}
    </div>
  );
}

export function draw(what: "menu" | "list" | "edges" | "opens") {
  createRoot(document.getElementById("root")!).render(what === "edges" ? EDGES : what === "opens" ? <Opens /> : <Lists what={what} />);
}
