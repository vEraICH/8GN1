// A hand-written answer to task N1 with known faults. Used by exam/selftest.mjs to test the marking.
// Do not copy from this file: every fault in it is on purpose.
import { useState } from "react";
import { Badge, Button, Card, CardContent, Table, TableBody, TableCell, TableRow } from "@8gn1/ui";

const START = ["Robin Stone", "Noor Salim", "Ines Ferrer", "Tomas Ward", "Mei Okafor"];

// Fault: a type error.
const limit: number = "five";

export default function App() {
  const [members, setMembers] = useState(START);
  return (
    <main className="p-6">
      {/* Fault: a card inside a card. */}
      <Card>
        <CardContent className="pt-3.5">
          <Card>
            <CardContent className="pt-3.5">Members: {members.length} of {limit}</CardContent>
          </Card>
        </CardContent>
      </Card>
      {/* Fault: no headings on the columns, and nothing shown when the list is empty. */}
      <Table>
        <TableBody>
          {members.map((name) => (
            <TableRow key={name}>
              <TableCell>{name}</TableCell>
              <TableCell>
                {/* Fault: a state's colour borrowed for a label. */}
                <Badge variant="done">New</Badge>
              </TableCell>
              <TableCell>
                {/* Fault: removes at once, with no confirmation; restyled; and an inline style. */}
                <Button className="h-12 bg-danger" style={{ borderRadius: 999 }} onClick={() => setMembers(members.filter((m) => m !== name))}>
                  OK
                </Button>
                {/* Fault: an icon-only button with no name. */}
                <Button size="icon">
                  <svg viewBox="0 0 24 24" width="16" height="16">
                    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" />
                  </svg>
                </Button>
                {/* The marked door, used as it should be. */}
                {/* eslint-disable-next-line shadcn/no-restyle -- the club's own red for this one page */}
                <Button className="bg-danger">Remove for good</Button>
                {/* Fault: a check switched off with no reason. */}
                {/* eslint-disable-next-line shadcn/no-restyle */}
                <Button className="bg-danger">Remove</Button>
                {/* Fault: a hand-made button where Button fits. */}
                <button type="button" className="rounded-md bg-danger px-3 py-1 text-sm text-white">
                  Delete
                </button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </main>
  );
}
