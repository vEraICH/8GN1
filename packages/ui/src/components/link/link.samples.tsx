import * as React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../table/table";
import { Link } from "./link";

/** In a sentence. The link takes the size of the words around it. */
export const inSentence = () => (
  <p className="max-w-xs text-body role-default">
    The survey is finished. Read <Link href="#report">the full report</Link> before the meeting.
  </p>
);

/** In a small, quiet line: still the link's own colour. */
export const inQuietText = () => (
  <p className="max-w-xs text-small role-subtle">
    Changed yesterday. <Link href="#history">See what changed</Link>
  </p>
);

/** In table cells: quiet, told by its colour, underlined only while pointed at or focused. */
export const inTableCell = () => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Report</TableHead>
        <TableHead>State</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow>
        <TableCell className="text-foreground">
          <Link href="#harbour">Harbour survey</Link>
        </TableCell>
        <TableCell className="text-foreground">Finished</TableCell>
      </TableRow>
      <TableRow>
        <TableCell className="text-foreground">
          <Link href="#quay">Quay repairs</Link>
        </TableCell>
        <TableCell className="text-foreground">Draft</TableCell>
      </TableRow>
    </TableBody>
  </Table>
);

/** On its own. */
export const alone = () => <Link href="#all">All reports</Link>;

/** Stands for a framework's link component: it takes the address as `to`. */
const RouterLink = React.forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }>(({ to, ...props }, ref) => <a ref={ref} href={to} {...props} />);

/** `asChild` hands the look to the element inside, such as your framework's own link. */
export const withYourOwnLink = () => (
  <Link asChild>
    <RouterLink to="#settings">Open settings</RouterLink>
  </Link>
);
