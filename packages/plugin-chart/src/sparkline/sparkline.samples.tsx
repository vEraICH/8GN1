import { Card, CardContent, CardDescription, CardHeader, CardTitle, Density, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@8gn1/ui";
import { Sparkline } from "@8gn1/plugin-chart";

const rows = (...tonnes: (number | null)[]) => tonnes.map((value) => ({ tonnes: value }));

const landed = rows(412, 365, 498, 540, 477, 603, 588, 644);
const sent = rows(380, 402, 355, 331, 340, 298, 312, 275);
const held = rows(12, 14, null, null, 31, null, 22, 19);
const balance = rows(40, 18, -12, -30, -4, 22, 9, 35);

/** In a line of text: it takes the height of the words and wraps with them. */
export const InText = () => (
  <div className="grid max-w-xs gap-3">
    <p className="text-body">
      Cargo landed rose over eight weeks <Sparkline data={landed} field="tonnes" label="Cargo landed, by week" /> to 644 tonnes, while cargo sent fell{" "}
      <Sparkline data={sent} field="tonnes" label="Cargo sent, by week" /> to 275 tonnes.
    </p>
    <Density value="compact">
      <p className="text-small">
        The same in small print <Sparkline data={landed} field="tonnes" label="Cargo landed, by week" /> and on a compact screen.
      </p>
    </Density>
  </div>
);

/** In the cells of a table, beside the number it ends on. */
export const InTable = () => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Quay</TableHead>
        <TableHead>Eight weeks</TableHead>
        <TableHead className="text-end">Now</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {[
        { quay: "North Quay", data: landed, now: "644" },
        { quay: "East Basin", data: sent, now: "275" },
        { quay: "Ferry Landing", data: held, now: "19" },
      ].map(({ quay, data, now }) => (
        <TableRow key={quay}>
          <TableCell className="text-foreground">{quay}</TableCell>
          <TableCell>
            <Sparkline data={data} field="tonnes" label={`${quay}, tonnes by week`} />
          </TableCell>
          <TableCell className="text-end tabular-nums text-foreground-2">{now}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

/** In a card, large and as wide as the card. */
export const InCard = () => (
  <Card className="max-w-xs">
    <CardHeader>
      <CardTitle>644 tonnes</CardTitle>
      <CardDescription>Cargo landed this week</CardDescription>
    </CardHeader>
    <CardContent>
      <Sparkline data={landed} field="tonnes" label="Cargo landed, by week" size="lg" className="w-full" />
    </CardContent>
  </Card>
);

/** A gap for a missing number, a number alone as a dot, one number, equal ones, zeros, below zero, and a scale from zero. */
export const Shapes = () => (
  <ul className="grid gap-2 text-body">
    {[
      { name: "Gaps", data: held },
      { name: "Gaps at both ends", data: rows(null, null, 21, 25, 23, null) },
      { name: "One number", data: rows(42) },
      { name: "All equal", data: rows(7, 7, 7, 7) },
      { name: "All zero", data: rows(0, 0, 0, 0) },
      { name: "Below zero too", data: balance },
      { name: "Fitted", data: rows(1002, 1003, 1001, 1005) },
      { name: "From zero", data: rows(1002, 1003, 1001, 1005), fromZero: true },
    ].map(({ name, data, fromZero }) => (
      <li key={name}>
        <Sparkline data={data} field="tonnes" label={name} fromZero={fromZero} /> {name}
      </li>
    ))}
  </ul>
);

/** The three sizes. `md` is for a line of text, `lg` for a card. */
export const Sizes = () => (
  <p data-sample-lineup className="text-body">
    Small <Sparkline data={landed} field="tonnes" label="Small" size="sm" /> medium <Sparkline data={landed} field="tonnes" label="Medium" /> large{" "}
    <Sparkline data={landed} field="tonnes" label="Large" size="lg" />
  </p>
);

/** While the numbers are on their way, and when there are none. */
export const Waiting = () => (
  <div className="grid gap-2 text-body">
    <p>
      Loading <Sparkline data={[]} field="tonnes" label="Cargo landed, by week" loading />
    </p>
    <p>
      No rows <Sparkline data={[]} field="tonnes" label="Cargo landed, by week" emptyLabel="Nothing landed" />
    </p>
  </div>
);

/** From right to left time runs from the right. In English letters: the pictures have no font for Arabic. */
export const RightToLeft = () => (
  <p dir="rtl" className="text-body">
    Cargo landed rose <Sparkline data={landed} field="tonnes" label="Cargo landed, by week" /> over eight weeks
  </p>
);
