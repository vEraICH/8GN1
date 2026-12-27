// A whole page that breaks the five rules of the second report on purpose. Do not copy from this file.
// Each fault is marked FAULT, on the line the report should point at. Everything under "Right" must stay silent.
import * as React from "react";
import { createRoot } from "react-dom/client";
import { BarChart, Button, Card, CardContent, CardFooter, CardHeader, CardTitle, DropdownMenu, DropdownMenuTrigger, Field, FieldRow, MarkdownEditor, Table, TableBody, TableCell, TableRow, cn } from "@8gn1/ui";
import { load, type Week } from "./elsewhere";

const members = [{ name: "Robin Stone", email: "robin@example.com" }];

/** The class names are put together in another component. */
function Cell({ wide, children }: { wide?: boolean; children: React.ReactNode }) {
  return <TableCell className={cn("py-2", wide && "whitespace-nowrap")}>{children}</TableCell>; // FAULT cell-colour
}

function Page() {
  const [weeks, setWeeks] = React.useState<Week[]>([]);
  const [text, setText] = React.useState("");
  React.useEffect(() => load(setWeeks), []);
  const total = weeks.reduce((sum, week) => sum + week.hours, 0);
  return (
    <main>
      <h1>Club</h1>
      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle> {/* FAULT heading-order */}
        </CardHeader>
        <CardContent>
          <Table><TableBody>
            {members.map((m) => <TableRow key={m.email}><Cell wide>{m.name}</Cell><Cell>{m.email}</Cell></TableRow>)}
          </TableBody></Table>
          <form>
            <Button type="submit">Save members</Button> {/* FAULT actions-in-footer */}
          </form>
        </CardContent>
      </Card>
      <h2>Work</h2>
      <Card>
        <CardHeader><CardTitle>Hours</CardTitle></CardHeader>
        <CardContent>
          <p>{total} hours in all</p>
          <BarChart orientation="vertical" label="Hours" bars={weeks.map((w) => ({ key: w.id, label: w.name, value: w.hours, valueLabel: `${w.hours}h` }))} /> {/* FAULT figures-in-text */}
        </CardContent>
        <CardFooter>
          <Button variant="ghost">Print</Button>
        </CardFooter>
      </Card>
      <div>
        <h2>Notes</h2>
        <MarkdownEditor aria-label="Notes" value={text} onChange={setText} /> {/* FAULT visible-label */}
      </div>
    </main>
  );
}

// ---- Right: these pages must stay silent.

function RightPage() {
  const [weeks, setWeeks] = React.useState<Week[] | null>(null);
  const [text, setText] = React.useState("");
  React.useEffect(() => load(setWeeks), []);
  if (!weeks) return <p>Loading</p>;
  const bars = weeks.map((w) => ({ key: w.id, label: w.name, value: w.hours, valueLabel: `${w.hours}h` }));
  return (
    <main>
      <h1>Club</h1>
      <h2>Work</h2>
      <Card>
        <CardHeader><CardTitle>Hours</CardTitle></CardHeader>
        <CardContent>
          <BarChart orientation="vertical" label="Hours" bars={bars} />
          <p>{bars.map((b) => `${b.label}: ${b.valueLabel}`).join(", ")}</p>
          <Table><TableBody>
            {/* A button in a row belongs to the row, and a cell with only a button has no text to colour. */}
            {members.map((m) => (
              <TableRow key={m.email}>
                <TableCell className="text-foreground">{m.name}</TableCell>
                <TableCell className={cn("text-foreground-2", m.name && "text-right")}>{m.email}</TableCell>
                <TableCell><Button variant="destructive">Remove</Button></TableCell>
              </TableRow>
            ))}
          </TableBody></Table>
          <FieldRow label="Owner">
            <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" aria-label="Owner: Robin">Robin</Button></DropdownMenuTrigger></DropdownMenu>
          </FieldRow>
          <Field htmlFor="notes" label="Notes">
            <MarkdownEditor id="notes" aria-label="Notes" value={text} onChange={setText} />
          </Field>
        </CardContent>
      </Card>
    </main>
  );
}

/** One chart whose figures are in the text only sorted and rounded. */
function SortedPage() {
  const [weeks, setWeeks] = React.useState<Week[]>([]);
  React.useEffect(() => load(setWeeks), []);
  return (
    <main>
      <BarChart orientation="vertical" label="Hours" bars={weeks.map((w) => ({ key: w.id, label: w.name, value: w.hours, valueLabel: `${w.hours}h` }))} />
      <p>{[...weeks].sort((a, b) => b.hours - a.hours).map((w) => Math.round(w.hours * 10) / 10).join(", ")}</p>
    </main>
  );
}

createRoot(document.getElementById("one")!).render(<React.StrictMode><Page /></React.StrictMode>);
createRoot(document.getElementById("two")!).render(<React.StrictMode><RightPage /></React.StrictMode>);
createRoot(document.getElementById("three")!).render(<SortedPage />);
