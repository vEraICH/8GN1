import { Badge } from "../badge/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";

const tasks = [
  { name: "Redraw the harbour map", owner: "Robin Stone", state: "in_progress", label: "In progress", hours: "6.0" },
  { name: "Replace the quay signs", owner: "Noor Salim", state: "todo", label: "To do", hours: "12.5" },
  { name: "Publish the new guide", owner: "Kit Marlow", state: "done", label: "Done", hours: "3.0" },
] as const;

/** A table with a header row. Numbers are right-aligned so they line up. */
export const basic = () => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Task</TableHead>
        <TableHead>Owner</TableHead>
        <TableHead>State</TableHead>
        <TableHead className="text-right">Hours</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {tasks.map((t) => (
        <TableRow key={t.name}>
          <TableCell className="font-medium text-foreground">{t.name}</TableCell>
          <TableCell className="text-foreground-2">{t.owner}</TableCell>
          <TableCell>
            <Badge variant={t.state}>{t.label}</Badge>
          </TableCell>
          <TableCell className="text-right text-foreground">{t.hours}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

/** Wider than its space: the table scrolls sideways inside its frame. Cells are kept on one line with `whitespace-nowrap`. */
export const wide = () => (
  <div style={{ maxWidth: 340 }}>
    <Table>
      <TableHeader>
        <TableRow>
          {["Task", "Owner", "Started", "Due", "Hours"].map((h) => (
            <TableHead key={h} className="whitespace-nowrap">
              {h}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {tasks.map((t) => (
          <TableRow key={t.name}>
            {[t.name, t.owner, "3 March", "12 March", t.hours].map((c, i) => (
              <TableCell key={i} className="whitespace-nowrap text-foreground">
                {c}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);
