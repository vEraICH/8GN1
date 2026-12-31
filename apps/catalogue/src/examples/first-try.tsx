// The screen an agent built from the words on the first page (firstWords in site/agent-files.ts) with @8gn1/ui 0.1.1,
// in an empty folder, on 29 December 2026. It passed the checker the first time. Kept as it came, but for this: its two
// files are one, its frame and title fit inside a page (a div for its main, an h3 for its h1), and a booking's status is in
// the text's own colour, because the names of the state colours are not the same in every version.
import { useState } from "react";
import {
  Button,
  EmptyState,
  Field,
  Input,
  SegmentedButton,
  SegmentedControl,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@8gn1/ui";

type BookingStatus = "confirmed" | "pending" | "cancelled";

type Booking = {
  code: string;
  guest: string;
  room: string;
  arrives: string; // ISO date
  nights: number;
  status: BookingStatus;
};

// Sample data. Replace it with your own.
const bookings: Booking[] = [
  { code: "B-1041", guest: "Maya Lindqvist", room: "Garden room", arrives: "2027-01-04", nights: 3, status: "confirmed" },
  { code: "B-1042", guest: "Tomas Herrera", room: "Loft", arrives: "2027-01-05", nights: 1, status: "pending" },
  { code: "B-1043", guest: "Aiko Tanaka", room: "Harbour suite", arrives: "2027-01-05", nights: 5, status: "confirmed" },
  { code: "B-1044", guest: "Samuel Okafor", room: "Garden room", arrives: "2027-01-08", nights: 2, status: "cancelled" },
  { code: "B-1045", guest: "Ines Carvalho", room: "Courtyard room", arrives: "2027-01-09", nights: 4, status: "confirmed" },
  { code: "B-1046", guest: "Noah Brandt", room: "Loft", arrives: "2027-01-11", nights: 2, status: "pending" },
  { code: "B-1047", guest: "Priya Raman", room: "Harbour suite", arrives: "2027-01-14", nights: 7, status: "confirmed" },
  { code: "B-1048", guest: "Elif Demir", room: "Courtyard room", arrives: "2027-01-15", nights: 1, status: "cancelled" },
  { code: "B-1049", guest: "Jonas Eriksen", room: "Garden room", arrives: "2027-01-18", nights: 3, status: "pending" },
  { code: "B-1050", guest: "Chloe Martin", room: "Loft", arrives: "2027-01-21", nights: 10, status: "confirmed" },
];

type StatusFilter = "all" | BookingStatus;

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

// Badge is only for work states and priorities, so a booking's status is plain text.
const statusText: Record<BookingStatus, string> = { confirmed: "Confirmed", pending: "Pending", cancelled: "Cancelled" };

export function FirstTry() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const words = search.trim().toLowerCase();
  const shown = bookings.filter(
    (booking) =>
      (status === "all" || booking.status === status) &&
      `${booking.guest} ${booking.room} ${booking.code}`.toLowerCase().includes(words),
  );

  function clearFilters() {
    setSearch("");
    setStatus("all");
  }

  return (
    <div className="flex flex-col gap-4 text-foreground">
      <div>
        <h3 className="text-title font-semibold">Bookings</h3>
        <p role="status" className="text-small text-neutral-text">
          Showing {shown.length} of {bookings.length}
        </p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-full sm:w-80">
          <Field htmlFor="first-try-search" label="Search">
            <Input
              id="first-try-search"
              type="search"
              placeholder="Guest, room or code"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
        </div>
        <SegmentedControl aria-label="Status">
          <SegmentedButton active={status === "all"} onClick={() => setStatus("all")}>
            All
          </SegmentedButton>
          <SegmentedButton active={status === "confirmed"} onClick={() => setStatus("confirmed")}>
            Confirmed
          </SegmentedButton>
          <SegmentedButton active={status === "pending"} onClick={() => setStatus("pending")}>
            Pending
          </SegmentedButton>
          <SegmentedButton active={status === "cancelled"} onClick={() => setStatus("cancelled")}>
            Cancelled
          </SegmentedButton>
        </SegmentedControl>
      </div>

      {shown.length === 0 ? (
        <div className="h-80">
          <EmptyState
            title="No bookings match these filters"
            hint="Try another name, or clear the filters to see every booking."
            action={
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Guest</TableHead>
              <TableHead scope="col">Room</TableHead>
              <TableHead scope="col">Arrives</TableHead>
              <TableHead scope="col" className="text-right">
                Nights
              </TableHead>
              <TableHead scope="col">Status</TableHead>
              <TableHead scope="col">Code</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((booking) => (
              <TableRow key={booking.code}>
                <TableCell className="font-medium whitespace-nowrap text-foreground">{booking.guest}</TableCell>
                <TableCell className="whitespace-nowrap text-neutral-text">{booking.room}</TableCell>
                <TableCell className="whitespace-nowrap text-neutral-text">
                  {dateFormat.format(new Date(booking.arrives))}
                </TableCell>
                <TableCell className="text-right text-neutral-text">{booking.nights}</TableCell>
                <TableCell className="whitespace-nowrap text-neutral-text">{statusText[booking.status]}</TableCell>
                <TableCell className="whitespace-nowrap text-muted">{booking.code}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
