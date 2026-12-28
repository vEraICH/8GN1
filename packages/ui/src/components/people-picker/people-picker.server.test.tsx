// @vitest-environment node
import * as React from "react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { PeopleGroup, PeoplePicker } from "./people-picker";

const people = [{ id: "noor", name: "Noor Salim" }];

it("has the chosen name in the page of a server, as a field and inline", () => {
  const group = <PeopleGroup label="This project" people={people} />;
  expect(renderToString(<PeoplePicker aria-label="Owner" defaultValue="noor">{group}</PeoplePicker>)).toContain('value="Noor Salim"');
  expect(renderToString(<PeoplePicker inline aria-label="Owner" defaultValue="noor"><>{group}</></PeoplePicker>)).toContain("Noor Salim</span>");
});

it("does not know the name yet when the groups are in a component of the client's own", () => {
  const Groups = () => <PeopleGroup label="This project" people={people} />;
  expect(renderToString(<PeoplePicker aria-label="Owner" defaultValue="noor"><Groups /></PeoplePicker>)).toContain('value=""');
  expect(renderToString(<PeoplePicker inline aria-label="Owner" defaultValue="noor"><Groups /></PeoplePicker>)).toContain("noor</span>");
});
