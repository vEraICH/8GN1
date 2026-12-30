import * as React from "react";
import { createRoot } from "react-dom/client";
import { chosen, nothingChosen } from "../src/blocks/choose-and-confirm/choose-and-confirm.example";
import { Button } from "../src/components/button/button";
import { Card, CardContent, CardFooter } from "../src/components/card/card";
import { DateField } from "../src/components/date-field/date-field";
import { Field, Input } from "../src/components/input/input";
import { Table, TableBody, TableCell, TableRow } from "../src/components/table/table";
import { useMedia } from "../src/lib/use-phone";

// The page of large-phone.spec.ts.
export interface Footer {
  buttons?: string[];
  /** One button of each size, in place of `buttons`. */
  sizes?: boolean;
  /** A client's own classes, on the footer and on each button in it. */
  className?: string;
  buttonClass?: string;
  rtl?: boolean;
}
export type Case = { footer: Footer } | { dates: string; className?: string } | { block: "nothingChosen" | "chosen" } | { media: true };

function Cards({ buttons, sizes, className, buttonClass }: Footer) {
  return (
    <Card className="max-w-sm">
      <CardContent className="pt-3.5">Berth plan</CardContent>
      <CardFooter className={className}>
        {sizes &&
          (["xs", "sm", "md", "lg"] as const).map((size) => (
            <Button key={size} size={size} variant="secondary">
              {size}
            </Button>
          ))}
        {buttons?.map((words, i) => (
          <Button key={words} className={buttonClass} variant={i ? "ghost" : "primary"}>
            {words}
          </Button>
        ))}
      </CardFooter>
    </Card>
  );
}

const SIZES = ["xs", "sm", "md", "lg"] as const;
const day = (words: string, props: { size: (typeof SIZES)[number]; inline?: boolean; className?: string }) => (
  <DateField label={`Due: ${words}`} value="2027-03-12" onValueChange={() => {}} format={() => words} {...props} />
);

function Dates({ words, className }: { words: string; className?: string }) {
  return (
    <div className="flex flex-col gap-3">
      {SIZES.map((size) => (
        <div key={size} data-row="" className="flex gap-2">
          <Input size={size} aria-label={`Name, ${size}`} defaultValue="Size" />
          {day(words, { size, className })}
        </div>
      ))}
      {/* From one day to another. */}
      <div data-pair="" className="flex items-center gap-2">
        {day(words, { size: "md" })}
        <span>to</span>
        {day(words, { size: "md" })}
      </div>
      <Field label="Due" orientation="horizontal">
        {day(words, { size: "sm", inline: true })}
      </Field>
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>{day(words, { size: "md" })}</TableCell>
            <TableCell>{day(words, { size: "sm", inline: true })}</TableCell>
            <TableCell>The day the whole plan is due at the harbour office</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}

function Narrow() {
  return <output>{useMedia("(width < 40rem)") ? "narrow" : "wide"}</output>;
}

export function draw(it: Case) {
  if ("footer" in it && it.footer.rtl) document.documentElement.dir = "rtl";
  const what =
    "footer" in it ? <Cards {...it.footer} /> : "dates" in it ? <Dates words={it.dates} className={it.className} /> : "block" in it ? (it.block === "chosen" ? chosen() : nothingChosen()) : <Narrow />;
  // The harness says there that no sample was asked for, in one long line, which would make the page scroll sideways.
  document.getElementById("root")!.hidden = true;
  createRoot(document.body.appendChild(document.createElement("div"))).render(<div style={{ padding: 16 }}>{what}</div>);
}
