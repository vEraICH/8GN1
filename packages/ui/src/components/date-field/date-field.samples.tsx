import * as React from "react";
import { Field, Input } from "../input/input";
import { DateField, type DateFieldProps } from "./date-field";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2027-03-12" becomes "Fri 12 Mar". An app passes its own; the component has none. */
function format(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y!, m! - 1, d!));
  return `${DAYS[date.getUTCDay()]} ${d} ${MONTHS[m! - 1]}`;
}

/** `DateField` holds no value, so each sample keeps the day. */
function Due({ start, name = "Due", ...props }: { start: string; name?: string } & Pick<DateFieldProps, "inline" | "size" | "id">) {
  const [value, setValue] = React.useState(start);
  return <DateField label={`${name}: ${value ? format(value) : "no date"}`} value={value} onValueChange={setValue} format={format} {...props} />;
}

/** Framed, for a form. Press it to open the browser's own calendar. */
export const basic = () => (
  <div className="max-w-52">
    <Due start="2027-03-12" />
  </div>
);

/** No date yet. */
export const empty = () => (
  <div className="max-w-52">
    <Due start="" />
  </div>
);

/** The four heights. A framed date and an input of one size are the same height. */
export const sizes = () => (
  <div className="flex max-w-xs flex-col gap-3">
    {(["xs", "sm", "md", "lg"] as const).map((size) => (
      <div key={size} data-sample-lineup className="flex gap-2">
        <Input size={size} aria-label={`Name, ${size}`} defaultValue={`Size ${size}`} />
        <Due start="2027-03-12" size={size} name={`Due, ${size}`} />
      </div>
    ))}
  </div>
);

/** `inline`, in horizontal fields: it reads as the text beside it. */
export const inline = () => (
  <div className="max-w-xs">
    <Field label="Created" orientation="horizontal">
      3 March
    </Field>
    <Field label="Due" orientation="horizontal">
      <Due start="2027-03-12" inline size="sm" />
    </Field>
    <Field label="Done" orientation="horizontal">
      <Due start="" inline size="sm" name="Done" />
    </Field>
  </div>
);
