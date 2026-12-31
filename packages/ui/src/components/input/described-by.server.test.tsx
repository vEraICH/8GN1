// @vitest-environment node
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../combobox/combobox";
import { DateField } from "../date-field/date-field";
import { PeopleGroup, PeoplePicker } from "../people-picker/people-picker";
import { Field, Input } from "./input";

const list = (
  <ComboboxContent>
    <ComboboxItem value="jp">Japan</ComboboxItem>
  </ComboboxContent>
);
const people = <PeopleGroup label="All" people={[{ id: "noor", name: "Noor Haddad" }]} />;

it("a server draws each control with its message named, and React has nothing to complain about", () => {
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  const controls = [
    <Input id="a" />,
    <DateField id="b" label="Start" value="" onValueChange={() => {}} format={(day) => day} />,
    <Combobox>
      <ComboboxInput id="c" />
      {list}
    </Combobox>,
    <Combobox multiple defaultValue={["jp"]}>
      <ComboboxInput id="d" />
      {list}
    </Combobox>,
    <PeoplePicker id="e">{people}</PeoplePicker>,
    <PeoplePicker inline id="f" aria-label="Owner">
      {people}
    </PeoplePicker>,
  ];
  const html = renderToString(
    <>
      {controls.map((control, i) => (
        <Field key={i} label="Words" htmlFor={"abcdef"[i]} error="Wrong.">
          {control}
        </Field>
      ))}
    </>,
  );
  for (const id of "abcdef") expect(html).toMatch(new RegExp(`aria-describedby="[^"]*\\b${id}-message"`));
  expect(said).not.toHaveBeenCalled();
  said.mockRestore();
});
