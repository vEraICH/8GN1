import * as React from "react";
import { createRoot } from "react-dom/client";
import { Markdown } from "../../plugin-markdown/src";
import { Button } from "../src/components/button/button";
import { Card, CardContent } from "../src/components/card/card";
import { Density } from "../src/components/density/density";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { Link } from "../src/components/link/link";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../src/components/table/table";

// The page of table-rows.spec.ts: the links in a table and beside it, and tables that are wider than their space.
export type Case =
  | { links: true }
  | { wide: { width?: number; columns?: number; rtl?: boolean; nested?: boolean; inside?: "dialog" | "card" | "popover"; table?: number } };

/** A table whose columns are each 100 pixels wide, so that its width is known. */
function Wide({ columns = 8, table, nested }: { columns?: number; table?: number; nested?: boolean }) {
  const all = Array.from({ length: columns }, (_, i) => i);
  return (
    <Table aria-label="Berths" style={{ width: table ?? columns * 100, tableLayout: "fixed" }}>
      <TableHeader>
        <TableRow>
          {all.map((i) => (
            <TableHead key={i}>Head {i}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          {all.map((i) => (
            <TableCell key={i} className="whitespace-nowrap role-default">
              {nested && i === 0 ? (
                <div style={{ width: 80 }}>
                  <Table aria-label="Inner">
                    <TableBody>
                      <TableRow>
                        <TableCell>in</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              ) : (
                `Cell ${i}`
              )}
            </TableCell>
          ))}
        </TableRow>
      </TableBody>
    </Table>
  );
}

function Links() {
  return (
    <div className="flex flex-col items-start gap-4 p-4">
      <p>
        Read <Link href="#sentence">a sentence</Link> first.
      </p>
      <Density value="compact">
        <Table aria-label="Invoices">
          <caption className="text-left">
            All of them are in <Link href="#caption">the caption</Link>.
            <Table aria-label="In the caption">
              <TableBody>
                <TableRow>
                  <TableCell>
                    <Link href="#inner">inner cell</Link>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </caption>
          <TableHeader>
            <TableRow>
              <TableHead>
                <Link href="#head">Head link</Link>
              </TableHead>
              <TableHead>More</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>
                <Link href="#cell">Harbour Trust</Link>
              </TableCell>
              <TableCell>
                <Link asChild>
                  <a href="#own">Your own link</a>
                </Link>{" "}
                <Link quiet={false} href="#kept">
                  Kept in a cell
                </Link>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell style={{ maxWidth: 90 }}>
                <Link href="#two">A name that goes onto two lines</Link>
              </TableCell>
              <TableCell>
                <Button asChild variant="secondary">
                  <Link href="#button">Open</Link>
                </Button>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>
                <Markdown>{"A [written link](#written).\n\n| A | B |\n| - | - |\n| [in its table](#mdtable) | x |"}</Markdown>
              </TableCell>
              <TableCell>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button size="sm">Popover</Button>
                  </PopoverTrigger>
                  <PopoverContent aria-label="About">
                    <p>
                      Read <Link href="#popover">in the popover</Link>.
                    </p>
                  </PopoverContent>
                </Popover>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm">Dialog</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogTitle>About</DialogTitle>
                    <DialogDescription>
                      Read <Link href="#dialog">in the dialog</Link>.
                    </DialogDescription>
                  </DialogContent>
                </Dialog>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Density>
      <ul>
        <li>
          <Link quiet href="#quiet">
            A quiet row
          </Link>
        </li>
        <li>
          <Link href="#loud">A row without it</Link>
        </li>
      </ul>
    </div>
  );
}

export function draw(it: Case) {
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  if ("links" in it) return root.render(<Links />);
  const { width = 300, rtl, inside, ...of } = it.wide;
  const box = (
    <div style={{ width }} data-box="">
      <Wide {...of} />
    </div>
  );
  root.render(
    <div className="p-4" dir={rtl ? "rtl" : undefined}>
      {inside === "card" ? (
        <Card style={{ width: width + 50 }}>
          <CardContent>{box}</CardContent>
        </Card>
      ) : inside === "dialog" ? (
        <Dialog defaultOpen>
          <DialogContent size="sm">
            <DialogTitle>Berths</DialogTitle>
            {box}
          </DialogContent>
        </Dialog>
      ) : inside === "popover" ? (
        <Popover defaultOpen>
          <PopoverTrigger asChild>
            <Button>Berths</Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Berths">{box}</PopoverContent>
        </Popover>
      ) : (
        box
      )}
    </div>,
  );
}
