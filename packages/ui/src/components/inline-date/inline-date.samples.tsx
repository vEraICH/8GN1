import * as React from "react";
import { InlineDate } from "./inline-date";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2027-03-12" becomes "Fri 12 Mar". An app passes its own; the component has none. */
function format(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y!, m! - 1, d!));
  return `${DAYS[date.getUTCDay()]} ${d} ${MONTHS[m! - 1]}`;
}

function Due({ start, boxed }: { start: string; boxed?: boolean }) {
  const [value, setValue] = React.useState(start);
  return (
    <div style={{ maxWidth: 200 }}>
      <InlineDate label={value ? `Due: ${format(value)}` : "Due: no date"} value={value} onCommit={setValue} format={format} boxed={boxed} />
    </div>
  );
}

/** A date that reads as text. Press it to open the browser's own calendar. */
export const basic = () => <Due start="2027-03-12" />;

/** No date yet. */
export const empty = () => <Due start="" />;

/** `boxed`, for a form: a border and a calendar mark. */
export const boxed = () => <Due start="2027-03-12" boxed />;

/** `boxed` with no date. */
export const boxedEmpty = () => <Due start="" boxed />;
