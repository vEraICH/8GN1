import * as React from "react";
import {
  AvatarStack,
  Button,
  ConfirmDialog,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  Input,
  SegmentedButton,
  SegmentedControl,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from "@8gn1/ui";

type State = "In harbour" | "Expected" | "Overdue";

const bookings = [
  { id: "b1", boat: "Grey Heron", berth: "North quay 4", state: "In harbour" as State, handledBy: [{ id: "p1", name: "Robin Stone" }], leaves: "Thu 14 May", fee: "420.00" },
  { id: "b2", boat: "Little Wren", berth: "South quay 1", state: "Expected" as State, handledBy: [{ id: "p2", name: "Noor Salim" }, { id: "p3", name: "Kit Marlow" }], leaves: "Sun 17 May", fee: "1,180.00" },
  { id: "b3", boat: "Tern", berth: "Fuel dock", state: "Overdue" as State, handledBy: [{ id: "p3", name: "Kit Marlow" }], leaves: "Mon 11 May", fee: "95.50" },
  { id: "b4", boat: "Old Cormorant", berth: "Dry dock", state: "In harbour" as State, handledBy: [{ id: "p1", name: "Robin Stone" }, { id: "a1", name: "Harbour agent", kind: "agent" as const }], leaves: "Fri 29 May", fee: "3,640.00" },
  { id: "b5", boat: "Sandpiper", berth: "North quay 7", state: "Expected" as State, handledBy: [{ id: "a1", name: "Harbour agent", kind: "agent" as const }], leaves: "Tue 19 May", fee: "260.00" },
];

const views = ["All", "In harbour", "Expected", "Overdue"] as const;

/** A list of bookings: find one, narrow the list, act on a row, and ask before something is lost. */
export function Bookings() {
  const toast = useToast();
  const [rows, setRows] = React.useState(bookings);
  const [view, setView] = React.useState<(typeof views)[number]>("All");
  const [query, setQuery] = React.useState("");
  const [cancelling, setCancelling] = React.useState<(typeof bookings)[number] | null>(null);

  const text = query.trim().toLowerCase();
  const shown = rows.filter((b) => (view === "All" || b.state === view) && (b.boat + b.berth).toLowerCase().includes(text));
  const clear = () => {
    setQuery("");
    setView("All");
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-title font-semibold text-foreground">Bookings</h3>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl aria-label="Which bookings">
            {views.map((name) => (
              <SegmentedButton key={name} active={view === name} onClick={() => setView(name)}>
                {name}
              </SegmentedButton>
            ))}
          </SegmentedControl>
          <Input className="w-48" type="search" aria-label="Find a boat or a berth" placeholder="Find a boat or a berth" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {shown.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-nowrap">Boat</TableHead>
              <TableHead className="whitespace-nowrap">Berth</TableHead>
              <TableHead className="whitespace-nowrap">State</TableHead>
              <TableHead className="whitespace-nowrap">Handled by</TableHead>
              <TableHead className="whitespace-nowrap">Leaves</TableHead>
              <TableHead className="whitespace-nowrap text-right">Fee, EUR</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="whitespace-nowrap font-medium text-foreground">{b.boat}</TableCell>
                <TableCell className="whitespace-nowrap text-neutral-text">{b.berth}</TableCell>
                <TableCell className={b.state === "Overdue" ? "whitespace-nowrap font-medium text-danger" : "whitespace-nowrap text-neutral-text"}>{b.state}</TableCell>
                <TableCell>
                  <AvatarStack people={b.handledBy} />
                </TableCell>
                <TableCell className="whitespace-nowrap text-neutral-text">{b.leaves}</TableCell>
                <TableCell className="whitespace-nowrap text-right text-foreground">{b.fee}</TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" aria-label={`Actions for ${b.boat}`}>
                        Actions
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => toast({ title: `Bill sent to ${b.boat}`, variant: "ok" })}>Send the bill</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onSelect={() => setCancelling(b)}>
                        Cancel the booking
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState
          title="No booking matches"
          hint="Try another name, or look at every booking."
          action={
            <Button variant="secondary" onClick={clear}>
              Show all bookings
            </Button>
          }
        />
      )}

      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(open) => !open && setCancelling(null)}
        title={`Cancel the booking of ${cancelling?.boat ?? "this boat"}?`}
        description={`${cancelling?.berth ?? "The berth"} becomes free at once. The fee is not charged.`}
        confirmLabel="Cancel the booking"
        cancelLabel="Keep it"
        onConfirm={() => {
          setRows(rows.filter((b) => b.id !== cancelling?.id));
          toast({ title: `Booking of ${cancelling?.boat} cancelled` });
          setCancelling(null);
        }}
      />
    </div>
  );
}
