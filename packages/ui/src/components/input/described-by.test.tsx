import * as React from "react";
import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../combobox/combobox";
import { DateField } from "../date-field/date-field";
import { NumberInput } from "../number-input/number-input";
import { PeopleGroup, PeoplePicker } from "../people-picker/people-picker";
import { Checkbox, Field, Input, Select, Textarea } from "./input";

const list = (
  <ComboboxContent>
    <ComboboxItem value="jp">Japan</ComboboxItem>
  </ComboboxContent>
);
const people = <PeopleGroup label="All" people={[{ id: "noor", name: "Noor Haddad" }]} />;
const date = { label: "Start", value: "", onValueChange: () => {}, format: (day: string) => day };

const controls: [string, (described?: string) => React.ReactElement][] = [
  ["Input", (d) => <Input id="c" aria-describedby={d} />],
  ["Textarea", (d) => <Textarea id="c" aria-describedby={d} />],
  ["Select", (d) => <Select id="c" aria-describedby={d} />],
  ["Checkbox", (d) => <Checkbox id="c" aria-describedby={d} />],
  ["NumberInput", (d) => <NumberInput id="c" aria-describedby={d} />],
  ["ComboboxInput", (d) => <Combobox><ComboboxInput id="c" aria-describedby={d} />{list}</Combobox>],
  ["ComboboxInput, several", (d) => <Combobox multiple><ComboboxInput id="c" aria-describedby={d} />{list}</Combobox>],
  ["PeoplePicker", (d) => <PeoplePicker id="c" aria-describedby={d}>{people}</PeoplePicker>],
  ["PeoplePicker, several", (d) => <PeoplePicker multiple id="c" aria-describedby={d}>{people}</PeoplePicker>],
  ["PeoplePicker, inline", (d) => <PeoplePicker inline id="c" aria-label="Owner" aria-describedby={d}>{people}</PeoplePicker>],
];

const control = () => document.getElementById("c")!;
const described = () => control().getAttribute("aria-describedby");

describe("the control of a Field names its message by itself", () => {
  it.each(controls)("%s: the error, after what the app wrote itself", (_name, one) => {
    const page = (error?: string, own?: string) => (
      <Field label="Words" htmlFor="c" error={error}>
        {one(own)}
      </Field>
    );
    const { rerender } = render(page("Choose one."));
    expect(described()).toBe("c-message");
    expect(document.getElementById("c-message")).toHaveTextContent("Choose one.");
    rerender(page("Choose one.", "own other"));
    expect(described()).toBe("own other c-message");
    // An app that names the message itself too: once, or a screen reader says it twice.
    rerender(page("Choose one.", "c-message own"));
    expect(described()).toBe("c-message own");
    rerender(page(undefined, "own"));
    expect(described()).toBe("own");
    rerender(page(undefined));
    expect(described()).toBeNull();
  });

  it.each(["vertical", "horizontal"] as const)("%s: a message comes, changes into the hint and goes", (orientation) => {
    const page = (error?: string, hint?: string) => (
      <Field label="Words" htmlFor="c" orientation={orientation} error={error} hint={hint}>
        <Input id="c" />
      </Field>
    );
    const { rerender } = render(page());
    expect(described()).toBeNull();
    rerender(page("Wrong."));
    expect(document.getElementById(described()!)).toHaveTextContent("Wrong.");
    rerender(page(undefined, "A hint."));
    expect(document.getElementById(described()!)).toHaveTextContent("A hint.");
    rerender(page());
    expect(described()).toBeNull();
    // An error does not mark the control by itself: the app says that.
    rerender(page("Wrong."));
    expect(control()).not.toHaveAttribute("aria-invalid");
  });

  it("only the control with that id, of two in one Field, and none without htmlFor", () => {
    render(
      <>
        <Field label="Words" htmlFor="c" error="Wrong.">
          <Input id="c" />
          <Input aria-label="other" id="other" />
          <Input aria-label="without" />
        </Field>
        <Field label="Loose" error="Wrong too.">
          <Input aria-label="loose" id="loose" />
        </Field>
      </>,
    );
    expect(described()).toBe("c-message");
    for (const name of ["other", "without", "loose"]) expect(screen.getByLabelText(name)).not.toHaveAttribute("aria-describedby");
  });

  it("a Field in a Field: each control names its own message", () => {
    render(
      <Field htmlFor="outer" error="Outer is wrong.">
        <Input aria-label="outer" id="outer" />
        <Field htmlFor="inner" hint="Inner hint.">
          <Input aria-label="inner" id="inner" />
          <Input aria-label="outer, inside" id="outer" />
        </Field>
        <Field htmlFor="quiet">
          <Input aria-label="quiet" id="quiet" />
        </Field>
      </Field>,
    );
    expect(screen.getByLabelText("outer")).toHaveAttribute("aria-describedby", "outer-message");
    expect(screen.getByLabelText("inner")).toHaveAttribute("aria-describedby", "inner-message");
    expect(screen.getByLabelText("outer, inside")).toHaveAttribute("aria-describedby", "outer-message");
    expect(screen.getByLabelText("quiet")).not.toHaveAttribute("aria-describedby");
  });

  it("a control named as a part of every object gets nothing it was not given", () => {
    render(<Input aria-label="a" id="constructor" />);
    expect(screen.getByLabelText("a")).not.toHaveAttribute("aria-describedby");
  });

  it("DateField names the message, and says that it is invalid when the app does", () => {
    const page = (wrong?: true) => (
      <Field label="Start" htmlFor="c" error="Choose the day.">
        <DateField id="c" {...date} aria-invalid={wrong} />
      </Field>
    );
    const { rerender } = render(page(true));
    expect(described()).toBe("c-message");
    expect(control()).toHaveAttribute("aria-invalid", "true");
    rerender(page());
    expect(control()).not.toHaveAttribute("aria-invalid");
  });

  it("several chosen: how many comes before the message", () => {
    render(
      <Field label="Words" htmlFor="c" error="Wrong.">
        <Combobox multiple defaultValue={["jp"]}>
          <ComboboxInput id="c" aria-describedby="own" />
          {list}
        </Combobox>
      </Field>,
    );
    const names = described()!.split(" ");
    expect(names).toHaveLength(3);
    expect([names[0], names[2]]).toEqual(["own", "c-message"]);
    expect(document.getElementById(names[1]!)).toHaveTextContent("1");
  });

  it.each(controls)("%s is woken up on a server's page without a word from React", (_name, one) => {
    const page = (
      <React.StrictMode>
        <Field label="Words" htmlFor="c" error="Wrong.">
          {one()}
        </Field>
      </React.StrictMode>
    );
    const host = document.body.appendChild(document.createElement("div"));
    // Here there is a `document`, so React 18 complains about layout effects that a real server never sees. What a server
    // says is asked in described-by.server.test.tsx; this one asks only about the waking up.
    const server = vi.spyOn(console, "error").mockImplementation(() => {});
    host.innerHTML = renderToString(page);
    server.mockRestore();
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(host.querySelector("#c")).toHaveAttribute("aria-describedby", "c-message");
    let root: ReturnType<typeof hydrateRoot>;
    act(() => {
      root = hydrateRoot(host, page, { onRecoverableError: (error) => said(error) });
    });
    expect(host.querySelector("#c")).toHaveAttribute("aria-describedby", "c-message");
    expect(said).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
    said.mockRestore();
  });
});
