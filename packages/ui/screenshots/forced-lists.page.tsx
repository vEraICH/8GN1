import { createRoot } from "react-dom/client";
import { BarChart, LineChart, Series } from "../../plugin-chart/src";
import { MarkdownEditor } from "../../plugin-markdown/src";
import { Button } from "../src/components/button/button";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import { DateField } from "../src/components/date-field/date-field";
import { Input, Select, Textarea } from "../src/components/input/input";
import { NumberInput } from "../src/components/number-input/number-input";
import { PeopleGroup, PeoplePicker } from "../src/components/people-picker/people-picker";
import { Skeleton } from "../src/components/skeleton/skeleton";

// The page of forced-lists.spec.ts: what is chosen and switched off, the lists where the keyboard moves a mark, what is
// still coming, every field that can be not valid, and the charts.
const none = () => {};
const FRUIT = ["Apple", "Banana", "Cherry", "Date", "Elder"];

const items = FRUIT.map((name) => (
  <ComboboxItem key={name} value={name} disabled={name === "Banana" || name === "Date"}>
    {name}
  </ComboboxItem>
));

function Off() {
  return (
    <div className="flex flex-col items-start gap-4 bg-background p-4">
      <div data-row="switch" className="flex gap-6">
        <Button variant="ghost" pressed aria-disabled="true">MD</Button>
        <Button variant="ghost" pressed={false} aria-disabled="true">MD</Button>
        <Button variant="ghost" pressed>MD</Button>
        <Button variant="ghost" pressed loading>MD</Button>
      </div>
      {/* The theme's classes alone, one beside another, also with the ring inside. */}
      <div data-row="classes" className="flex gap-6">
        {([["true", undefined], [undefined, undefined], ["true", "true"], ["true", "false"]] as const).map(([off, busy], i) => (
          <div key={i} tabIndex={0} aria-disabled={off} aria-busy={busy} className="border border-danger forced-chosen focus-ring-inside h-8 w-32">
            Words <span className="bg-success-bg text-success-text">4</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Lists() {
  return (
    <div className="flex w-64 flex-col gap-4 bg-background p-4">
      <Combobox multiple defaultValue={["Cherry", "Date"]}>
        <ComboboxInput aria-label="Fruit" />
        <ComboboxContent>{items}</ComboboxContent>
      </Combobox>
    </div>
  );
}

function People() {
  return (
    <div className="flex w-64 flex-col gap-4 bg-background p-4">
      <PeoplePicker aria-label="Who" defaultValue="b">
        <PeopleGroup label="Crew" people={[{ id: "a", name: "Ada", detail: "Pilot" }, { id: "b", name: "Bo", detail: "Mate" }, { id: "c", name: "Cy", detail: "Cook" }]} />
      </PeoplePicker>
    </div>
  );
}

function Chips() {
  return (
    <div className="flex w-72 flex-col gap-4 bg-background p-4">
      {[false, true].map((off) => (
        <div key={String(off)} data-row={off ? "disabled" : "on"}>
          <Combobox multiple disabled={off} defaultValue={["Apple", "Cherry"]}>
            <ComboboxInput aria-label="Fruit" />
            <ComboboxContent>{items}</ComboboxContent>
          </Combobox>
        </div>
      ))}
      <span data-words="" className="text-caption">Apple</span>
    </div>
  );
}

function Waiting() {
  return (
    <div className="flex w-64 flex-col gap-4 bg-background p-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="rounded-full" style={{ width: 40, height: 40 }} />
      <div data-empty="" className="h-8 w-48" />
    </div>
  );
}

const day = (iso: string) => iso;

const FIELDS = {
  input: (props: object) => <Input aria-label="Name" defaultValue="Ada" {...props} />,
  textarea: (props: object) => <Textarea aria-label="Notes" defaultValue="Ada" {...props} />,
  select: (props: object) => (
    <Select aria-label="Port" {...props}>
      <option>North</option>
    </Select>
  ),
  number: (props: object) => <NumberInput aria-label="Hours" defaultValue={4} {...props} />,
  date: (props: object) => <DateField label="Day" value="2026-12-24" format={day} onValueChange={none} {...props} />,
  inlineDate: (props: object) => <DateField inline label="Day" value="2026-12-24" format={day} onValueChange={none} {...props} />,
  combobox: ({ disabled, ...props }: { disabled?: boolean }) => (
    <Combobox defaultValue="Apple" disabled={disabled}>
      <ComboboxInput aria-label="Fruit" {...props} />
      <ComboboxContent>{items}</ComboboxContent>
    </Combobox>
  ),
  chips: ({ disabled, ...props }: { disabled?: boolean }) => (
    <Combobox multiple defaultValue={["Apple"]} disabled={disabled}>
      <ComboboxInput aria-label="Fruit" {...props} />
      <ComboboxContent>{items}</ComboboxContent>
    </Combobox>
  ),
  people: (props: object) => (
    <PeoplePicker aria-label="Who" defaultValue="a" {...props}>
      <PeopleGroup label="Crew" people={[{ id: "a", name: "Ada" }]} />
    </PeoplePicker>
  ),
};

/** Valid, a second valid one, not valid, disabled, and both. */
const SAYS = {
  valid: {},
  again: {},
  wrong: { "aria-invalid": true },
  off: { disabled: true },
  wrongOff: { disabled: true, "aria-invalid": true },
};

function Fields() {
  return (
    <div className="flex flex-col gap-3 bg-background p-4">
      {Object.entries(FIELDS).map(([name, Field]) => (
        <div key={name} data-field={name} className="flex flex-wrap items-start gap-3">
          {Object.entries(SAYS).map(([says, props]) => (
            <div key={says} data-says={says} className="w-40">
              <Field {...props} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** The chosen ones take more than one line, in each size: valid, and not valid. */
function Lines() {
  return (
    <div className="flex w-40 flex-col gap-3 bg-background p-4">
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <div key={size} data-size={size} className="flex flex-col gap-3">
          {[false, true].map((wrong) => (
            <Combobox key={String(wrong)} multiple defaultValue={FRUIT}>
              <ComboboxInput aria-label="Fruit" size={size} aria-invalid={wrong} />
              <ComboboxContent>{items}</ComboboxContent>
            </Combobox>
          ))}
        </div>
      ))}
    </div>
  );
}

const MONTHS = [
  { month: "January", landed: 12, sent: 8 },
  { month: "February", landed: 18, sent: 11 },
];

function Charts() {
  return (
    <div className="flex w-80 flex-col gap-4 bg-background p-4">
      <BarChart data={MONTHS} x="month" label="Bars">
        <Series field="landed" label="Landed" />
        <Series field="sent" label="Sent" />
      </BarChart>
      <LineChart data={MONTHS} x="month" label="Lines">
        <Series field="landed" label="Landed" />
      </LineChart>
    </div>
  );
}

function Editor() {
  return (
    <div className="w-80 bg-background p-4">
      <MarkdownEditor aria-label="Words" value="" onChange={none} rows={4} />
    </div>
  );
}

const PAGES = { off: Off, lists: Lists, people: People, chips: Chips, waiting: Waiting, fields: Fields, lines: Lines, charts: Charts, editor: Editor };
export type What = keyof typeof PAGES;

export function draw(what: What) {
  const Drawn = PAGES[what];
  createRoot(document.body.appendChild(document.createElement("div"))).render(<Drawn />);
}
