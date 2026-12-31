import { Density } from "../density/density";
import { Link } from "../link/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";

const tasks = [
  { name: "Redraw the harbour map", owner: "Robin Stone", state: "In progress", hours: "6.0" },
  { name: "Replace the quay signs", owner: "Noor Salim", state: "To do", hours: "12.5" },
  { name: "Publish the new guide", owner: "Kit Marlow", state: "Done", hours: "3.0" },
] as const;

/** A table with a header row. Numbers are right-aligned so they line up. Cells stay on one line, so on a phone the table scrolls sideways. A table at a desk stands in a compact region. */
export const basic = () => (
  <Density value="compact">
    <Table aria-label="Tasks">
      <TableHeader>
        <TableRow>
          <TableHead className="whitespace-nowrap">Task</TableHead>
          <TableHead className="whitespace-nowrap">Owner</TableHead>
          <TableHead className="whitespace-nowrap">State</TableHead>
          <TableHead className="whitespace-nowrap text-end">Hours</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tasks.map((t) => (
          <TableRow key={t.name}>
            <TableCell className="whitespace-nowrap role-default">{t.name}</TableCell>
            <TableCell className="whitespace-nowrap role-subtle">{t.owner}</TableCell>
            <TableCell className="whitespace-nowrap role-default">{t.state}</TableCell>
            <TableCell className="whitespace-nowrap text-end role-default">{t.hours}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </Density>
);

/** Wider than its space: the table scrolls sideways inside its frame, and the side where it goes on has a shade. Cells are kept on one line with `whitespace-nowrap`. */
export const wide = () => (
  <div className="max-w-xs">
    <Table aria-label="Tasks">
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
              <TableCell key={i} className="whitespace-nowrap role-default">
                {c}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);

const invoices = [
  { customer: "Harbour Trust", state: "Overdue", dot: "bg-danger", amount: "1,200.00" },
  { customer: "Quay Rowing Club", state: "Due soon", dot: "bg-warning", amount: "480.00" },
  { customer: "North Pier School", state: "Draft", dot: "bg-neutral", amount: "95.50" },
  { customer: "Marlow and Daughters", state: "Paid", dot: "bg-success", amount: "2,310.00" },
] as const;

/** Links and statuses in rows. A link in a cell is underlined only while pointed at or focused, and a status is a dot with a word. What needs doing comes first. */
export const rows = () => (
  <Density value="compact">
    <Table aria-label="Invoices">
      <TableHeader>
        <TableRow>
          <TableHead className="whitespace-nowrap">Customer</TableHead>
          <TableHead className="whitespace-nowrap">Status</TableHead>
          <TableHead className="whitespace-nowrap text-end">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((i) => (
          <TableRow key={i.customer}>
            <TableCell className="whitespace-nowrap role-default">
              <Link href={`#${i.customer}`}>{i.customer}</Link>
            </TableCell>
            <TableCell className="whitespace-nowrap role-default">
              <span className="inline-flex items-baseline gap-2">
                <span aria-hidden="true" className={`size-2 shrink-0 self-center rounded-full ${i.dot}`} />
                {i.state}
              </span>
            </TableCell>
            <TableCell className="whitespace-nowrap text-end role-default">{i.amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </Density>
);
