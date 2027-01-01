import * as React from "react";
import { Field } from "../input/input";
import { PeopleGroup, PeoplePicker, type Person } from "./people-picker";

const me: Person = { id: "robin", name: "Robin Stone" };
const members: Person[] = [
  { id: "robin", name: "Robin Stone", detail: "Lead" },
  { id: "noor", name: "Noor Salim", detail: "3 open" },
  { id: "kit", name: "Kit Marlow", detail: "1 open" },
];
const others: Person[] = [
  { id: "ada", name: "Ada Quill", detail: "Design" },
  { id: "sam", name: "Sam Okoro", detail: "On leave", disabled: true },
];

const People = () => (
  <>
    <PeopleGroup label="This project" people={members} />
    <PeopleGroup label="Everyone else" people={others} />
  </>
);

/** A field in which a person has begun to type. */
function Typed({ id, start }: { id: string; start: string }) {
  const [text, setText] = React.useState(start);
  return (
    <div className="max-w-xs">
      <Field label="Owner" htmlFor={id}>
        <PeoplePicker id={id} defaultValue="noor" inputValue={text} onInputValueChange={setText} me={me} nobodyLabel="Unassigned" data-sample-trigger="click">
          {People()}
        </PeoplePicker>
      </Field>
    </div>
  );
}

/** Nobody chosen. The person using the app comes first, then the entry that means nobody, then the groups. */
export const unassigned = () => (
  <div className="max-w-xs">
    <Field label="Owner" htmlFor="unassigned-owner">
      <PeoplePicker id="unassigned-owner" me={me} nobodyLabel="Unassigned" data-sample-trigger="click">
        {People()}
      </PeoplePicker>
    </Field>
  </div>
);

/** Someone chosen: the field has their name, and their row a check. */
export const assigned = () => (
  <div className="max-w-xs">
    <Field label="Owner" htmlFor="assigned-owner">
      <PeoplePicker id="assigned-owner" defaultValue="noor" me={me} nobodyLabel="Unassigned" data-sample-trigger="click">
        {People()}
      </PeoplePicker>
    </Field>
  </div>
);

/** Typing finds by name, in every group. Sam cannot be chosen. */
export const searching = () => <Typed id="searching-owner" start="o" />;

/** A name that nobody has. */
export const noMatch = () => <Typed id="no-match-owner" start="zz" />;

/** Several people. */
export const several = () => (
  <div className="max-w-xs">
    <Field label="Reviewers" htmlFor="several-reviewers">
      <PeoplePicker multiple id="several-reviewers" defaultValue={["noor", "ada"]} me={me} data-sample-trigger="click">
        {People()}
      </PeoplePicker>
    </Field>
  </div>
);

/** A very long name beside a long detail: in the list both are cut, and in the field the name breaks. */
export const longNames = () => (
  <div className="max-w-xs">
    <Field label="Reviewers" htmlFor="long-reviewers">
      <PeoplePicker
        multiple
        id="long-reviewers"
        defaultValue={["long"]}
        data-sample-trigger="click"
      >
        <PeopleGroup
          label="This project"
          people={[
            { id: "long", name: "Wolfeschlegelsteinhausenbergerdorff-Featherstonehaugh", detail: "Reads every page of the handover before anyone else does" },
            { id: "noor", name: "Noor Salim", detail: "3 open" },
          ]}
        />
      </PeoplePicker>
    </Field>
  </div>
);

/** In a row of details it reads as text. Press the name, and it becomes the field. */
export const inline = () => (
  <div className="max-w-xs">
    <Field label="Owner" htmlFor="inline-owner" orientation="horizontal">
      <PeoplePicker inline id="inline-owner" aria-label="Owner" defaultValue="noor" me={me} nobodyLabel="Unassigned">
        {People()}
      </PeoplePicker>
    </Field>
    <Field label="Reviewer" htmlFor="inline-reviewer" orientation="horizontal">
      <PeoplePicker inline id="inline-reviewer" aria-label="Reviewer" me={me} nobodyLabel="Unassigned">
        {People()}
      </PeoplePicker>
    </Field>
  </div>
);
