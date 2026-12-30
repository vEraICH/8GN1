// Breaks the composition of the block "number tiles" on purpose, and holds right ones that must stay silent.
// Each fault is marked FAULT, on the line the report should point at; MAYBE marks a report that must not be certain.
// The block: packages/ui/src/blocks/number-tiles/number-tiles.composition.json.
import { Button, Card, CardContent, CardFooter, Link, Skeleton } from "@8gn1/ui";
import { load, type Figure } from "./elsewhere";
import * as React from "react";

// ---- Right, and silent.
export const one = () => (
  <div data-8gn1-block="number-tiles">
    <Card><CardContent><dl><dt>Orders</dt><dd>1,204</dd></dl></CardContent></Card>
  </div>
);
export const waiting = () => (
  <div data-8gn1-block="number-tiles">
    <div>
      <Card><CardContent><dl><dt>Orders</dt><dd><Skeleton /></dd><dd><Skeleton /></dd></dl></CardContent></Card>
      <Card><CardContent><dl><dt>Returns</dt><dd><Skeleton /></dd></dl></CardContent></Card>
    </div>
  </div>
);
export function FromAList() {
  const [figures, setFigures] = React.useState<Figure[]>([]);
  React.useEffect(() => load(setFigures), []);
  return (
    <div data-8gn1-block="number-tiles">
      {figures.map((f) => <Card key={f.id}><CardContent><dl><dt>{f.label}</dt><dd>{f.value}</dd></dl></CardContent></Card>)}
    </div>
  );
}
// What leads somewhere stands beside the tiles.
export const aLinkBeside = () => (
  <section>
    <div data-8gn1-block="number-tiles">
      <Card><CardContent><dl><dt>Orders</dt><dd>1,204</dd></dl></CardContent></Card>
      <Link href="/orders">All orders</Link>
    </div>
    <Link href="/returns">All returns</Link>
  </section>
);
// A card and a button with no block named are nobody's business here.
export const notABlock = () => (
  <Card><CardContent><p>Draft</p></CardContent><CardFooter><Button>Send</Button></CardFooter></Card>
);

// ---- Faults.
export const noTile = () => <div data-8gn1-block="number-tiles"><p>1,204 orders</p></div>; // FAULT block-composition
export const five = () => (
  <div data-8gn1-block="number-tiles"> {/* FAULT block-composition */}
    <Card><CardContent>1</CardContent></Card>
    <Card><CardContent>2</CardContent></Card>
    <Card><CardContent>3</CardContent></Card>
    <Card><CardContent>4</CardContent></Card>
    <Card><CardContent>5</CardContent></Card>
  </div>
);
export const aButton = () => (
  <div data-8gn1-block="number-tiles">
    <Card><CardContent><dl><dt>Orders</dt><dd>9</dd></dl><Button variant="ghost">See all</Button></CardContent></Card> {/* FAULT block-composition MAYBE actions-in-footer */}
  </div>
);
export const aLink = () => (
  <div data-8gn1-block="number-tiles">
    <Card><CardContent><dl><dt>Orders</dt><dd>9</dd><dd><Link href="/orders">All orders</Link></dd></dl></CardContent></Card> {/* FAULT block-composition */}
  </div>
);
export const aFooter = () => (
  <div data-8gn1-block="number-tiles">
    <Card><CardContent>9</CardContent><CardFooter>Updated today</CardFooter></Card> {/* FAULT block-composition */}
  </div>
);
export const noContent = () => (
  <div data-8gn1-block="number-tiles">
    <Card><dl><dt>Orders</dt><dd>9</dd></dl></Card> {/* FAULT block-composition */}
  </div>
);
export const twoContents = () => (
  <div data-8gn1-block="number-tiles">
    <Card>
      <CardContent>Orders</CardContent>
      <CardContent>9</CardContent> {/* FAULT block-composition */}
    </Card>
  </div>
);
export const threeBars = () => (
  <div data-8gn1-block="number-tiles">
    <Card><CardContent> {/* FAULT block-composition */}
      <Skeleton /><Skeleton /><Skeleton />
    </CardContent></Card>
  </div>
);
