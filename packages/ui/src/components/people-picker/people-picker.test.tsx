import * as React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Field } from "../input/input";
import { PeopleGroup, PeoplePicker, type PeoplePickerProps, type Person } from "./people-picker";

const me: Person = { id: "robin", name: "Robin Stone" };
const members: Person[] = [me, { id: "noor", name: "Noor Salim", detail: "Lead" }, { id: "kit", name: "Kit Marlow" }];
const others: Person[] = [{ id: "ada", name: "Ada Quill" }, { id: "sam", name: "Sam Okoro", disabled: true }];

const Picker = (props: Partial<PeoplePickerProps>) => (
  <PeoplePicker aria-label="Owner" me={me} nobodyLabel="Unassigned" {...props}>
    <PeopleGroup label="This project" people={members} />
    <PeopleGroup label="Everyone else" people={others} />
  </PeoplePicker>
);
const field = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Owner" });
const option = (name: RegExp) => screen.getByRole("option", { name });
const names = () => screen.getAllByRole("option").map((o) => o.querySelector(".truncate")!.textContent);
const sent = (form: HTMLFormElement) => new FormData(form).getAll("owner");

describe("the list", () => {
  it("has the person using the app first, then nobody, then the groups, and nobody twice", async () => {
    render(<Picker />);
    await userEvent.click(field());
    expect(names()).toEqual(["Robin Stone", "Unassigned", "Noor Salim", "Kit Marlow", "Ada Quill", "Sam Okoro"]);
    expect(option(/Robin Stone/)).toHaveTextContent("you");
    expect(within(screen.getByRole("group", { name: "Everyone else" })).getAllByRole("option")).toHaveLength(2);
  });

  it("has neither without `me` and `nobodyLabel`, and leaves an empty group out", async () => {
    render(
      <PeoplePicker aria-label="Owner">
        <PeopleGroup label="This project" people={members} />
        <PeopleGroup label="Everyone else" people={[]} />
      </PeoplePicker>,
    );
    await userEvent.click(field());
    expect(names()).toEqual(["Robin Stone", "Noor Salim", "Kit Marlow"]);
    expect(screen.queryByRole("group", { name: "Everyone else" })).toBeNull();
  });

  it("leaves out a group that holds only the person using the app", async () => {
    render(<PeoplePicker aria-label="Owner" me={me}><PeopleGroup label="This project" people={[me]} /></PeoplePicker>);
    await userEvent.click(field());
    expect(names()).toEqual(["Robin Stone"]);
    expect(screen.queryByRole("group", { name: "This project" })).toBeNull();
  });

  it("finds by name in every group, and not by the small words", async () => {
    render(<Picker />);
    await userEvent.type(field(), "ad");
    expect(names()).toEqual(["Ada Quill"]);
    await userEvent.clear(field());
    await userEvent.type(field(), "lead");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("Nobody matches.")).toBeInTheDocument();
  });

  it("does not let a disabled person be chosen", async () => {
    const change = vi.fn();
    render(<Picker onValueChange={change} />);
    await userEvent.click(field());
    expect(option(/Sam Okoro/)).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(option(/Sam Okoro/));
    expect(change).not.toHaveBeenCalled();
  });

  it("cuts the small words and not the name, when there is no room for both", async () => {
    render(<Picker />);
    await userEvent.click(field());
    // There is no layout in this test: only that the name may not shrink, and that the small words may, down to nothing.
    expect(within(option(/Noor Salim/)).getByText("Noor Salim")).toHaveClass("shrink-0", "max-w-full", "truncate");
    expect(within(option(/Noor Salim/)).getByText("Lead")).toHaveClass("min-w-0", "truncate");
    expect(within(option(/Noor Salim/)).getByText("Lead")).not.toHaveClass("shrink-0");
  });

  it("takes groups from a component of the client's own", async () => {
    const Groups = () => <PeopleGroup label="This project" people={members} />;
    render(<PeoplePicker aria-label="Owner" me={me}><Groups /></PeoplePicker>);
    await userEvent.click(field());
    expect(names()).toEqual(["Robin Stone", "Noor Salim", "Kit Marlow"]);
  });
});

describe("one person", () => {
  it("gives the id, and null for nobody", async () => {
    const change = vi.fn();
    render(<Picker onValueChange={change} />);
    expect(field()).toHaveValue("Unassigned");
    await userEvent.click(field());
    await userEvent.click(option(/Noor Salim/));
    expect(field()).toHaveValue("Noor Salim");
    await userEvent.click(field());
    expect(option(/Noor Salim/)).toHaveAttribute("aria-selected", "true");
    await userEvent.click(option(/Unassigned/));
    expect(field()).toHaveValue("Unassigned");
    expect(change.mock.calls).toEqual([["noor"], [null]]);
  });

  it("says nothing when the same one is chosen again", async () => {
    const change = vi.fn();
    render(<Picker onValueChange={change} />);
    await userEvent.click(field());
    await userEvent.click(option(/Unassigned/));
    expect(change).not.toHaveBeenCalled();
  });

  it("follows the value of the client", async () => {
    const { rerender } = render(<Picker value="noor" />);
    await userEvent.click(field());
    await userEvent.click(option(/Kit Marlow/));
    expect(field()).toHaveValue("Noor Salim");
    rerender(<Picker value={null} />);
    expect(field()).toHaveValue("Unassigned");
  });

  it("sends the id in a form, nothing for nobody, and comes back on a reset", async () => {
    const { container } = render(<form><Picker name="owner" defaultValue="noor" /><button type="reset">Back</button></form>);
    const form = container.querySelector("form")!;
    expect(sent(form)).toEqual(["noor"]);
    await userEvent.click(field());
    await userEvent.click(option(/Unassigned/));
    expect(sent(form)).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(sent(form)).toEqual(["noor"]);
    expect(field()).toHaveValue("Noor Salim");
  });

  it("with `required`, nobody does not count as an answer", () => {
    const { container } = render(<form><Picker required name="owner" /></form>);
    expect(container.querySelector("form")!.checkValidity()).toBe(false);
  });

  it("holds a form back when it is `inline` too, and opens the field there", async () => {
    const { container } = render(<form><Picker inline required name="owner" /></form>);
    expect(container.querySelector("form")!.checkValidity()).toBe(false);
    act(() => container.querySelector<HTMLInputElement>("input[required]")!.focus());
    await waitFor(() => expect(field()).toHaveFocus());
    await userEvent.click(option(/Noor Salim/));
    expect(container.querySelector("form")!.checkValidity()).toBe(true);
  });

  it("leaves the finding to a server with `filter={false}`, and keeps the name of who is chosen", async () => {
    const typed = vi.fn();
    const list = (people: Person[]) => (
      <PeoplePicker aria-label="Owner" me={me} nobodyLabel="Unassigned" defaultValue="noor" filter={false} onInputValueChange={typed}>
        <PeopleGroup label="Found" people={people} />
      </PeoplePicker>
    );
    const { rerender } = render(list(members));
    await userEvent.type(field(), "ad");
    expect(typed).toHaveBeenLastCalledWith("ad");
    rerender(list([others[0]!]));
    expect(names()).toEqual(["Ada Quill"]);
    await userEvent.keyboard("{Escape}");
    act(() => field().blur());
    expect(field()).toHaveValue("Noor Salim");
  });

  it("finds the person using the app too, when a server does the finding", async () => {
    const Own = () => <PeopleGroup label="Found" people={[me]} />;
    for (const group of [<PeopleGroup key="found" label="Found" people={[me]} />, <Own key="found" />]) {
      const change = vi.fn();
      const { unmount } = render(<PeoplePicker aria-label="Owner" me={me} filter={false} onValueChange={change}>{group}</PeoplePicker>);
      await userEvent.click(field());
      expect(names()).toEqual(["Robin Stone"]);
      expect(screen.queryByRole("group", { name: "Found" })).toBeNull();
      await userEvent.type(field(), "robin");
      expect(names()).toEqual(["Robin Stone"]);
      expect(screen.getByRole("group", { name: "Found" })).toBeInTheDocument();
      await userEvent.keyboard("{Enter}");
      expect(change).toHaveBeenCalledExactlyOnceWith("robin");
      unmount();
    }
  });

  it("keeps the right one of two people with the same name", async () => {
    const change = vi.fn();
    const two = [{ id: "first", name: "John Smith" }, { id: "second", name: "John Smith" }];
    const { container } = render(
      <form>
        <PeoplePicker aria-label="Owner" name="owner" defaultValue="second" onValueChange={change}>
          <PeopleGroup label="Everyone" people={two} />
        </PeoplePicker>
      </form>,
    );
    await userEvent.click(field());
    await userEvent.keyboard("John Smith{Tab}");
    expect(change).not.toHaveBeenCalled();
    expect(sent(container.querySelector("form")!)).toEqual(["second"]);
  });

  it("a browser that fills in a name nobody has does not get past `required`", () => {
    const { container } = render(<form><Picker required name="owner" /></form>);
    for (const name of ["Atlas", "Unassigned"]) {
      fireEvent.change(field(), { target: { value: name } });
      expect(field()).toHaveValue("");
      expect(container.querySelector("form")!.checkValidity()).toBe(false);
    }
  });

  it("says its words in the client's language", async () => {
    render(<Picker labels={{ empty: "Niemand gefunden.", you: "du" }} />);
    await userEvent.click(field());
    expect(option(/Robin Stone/)).toHaveTextContent("du");
    await userEvent.type(field(), "zz");
    expect(screen.getByText("Niemand gefunden.")).toBeInTheDocument();
  });
});

describe("`open` in the client's hands", () => {
  it("is asked to open and to close, and opens only when the client says so", async () => {
    const wish = vi.fn();
    const { rerender } = render(<Picker open={false} onOpenChange={wish} />);
    await userEvent.click(field());
    expect(wish).toHaveBeenLastCalledWith(true);
    expect(field()).toHaveAttribute("aria-expanded", "false");
    rerender(<Picker open onOpenChange={wish} />);
    expect(field()).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{Escape}");
    expect(wish).toHaveBeenLastCalledWith(false);
    expect(field()).toHaveAttribute("aria-expanded", "true");
  });

  it("tells of each opening and closing when the picker keeps the state", async () => {
    const told = vi.fn();
    render(<Picker onOpenChange={told} />);
    await userEvent.click(field());
    await userEvent.click(option(/Kit Marlow/));
    expect(told.mock.calls).toEqual([[true], [false]]);
  });

  it("makes `inline` the field with its list", () => {
    const { rerender } = render(<Picker inline defaultValue="noor" open={false} />);
    expect(screen.getByRole("button", { name: "Owner: Noor Salim" })).toBeInTheDocument();
    rerender(<Picker inline defaultValue="noor" open />);
    expect(field()).toHaveAttribute("aria-expanded", "true");
    expect(names()).toContain("Kit Marlow");
  });
});

describe("several people", () => {
  it("gives a list, has no entry for nobody, and removes with a button", async () => {
    const change = vi.fn();
    const { container } = render(
      <form>
        <PeoplePicker multiple aria-label="Owner" name="owner" me={me} nobodyLabel="Unassigned" defaultValue={["noor"]} onValueChange={change}>
          <PeopleGroup label="This project" people={members} />
        </PeoplePicker>
      </form>,
    );
    await userEvent.click(field());
    expect(names()).not.toContain("Unassigned");
    await userEvent.click(option(/Kit Marlow/));
    expect(sent(container.querySelector("form")!)).toEqual(["noor", "kit"]);
    await userEvent.click(screen.getByRole("button", { name: "Remove Noor Salim" }));
    expect(change.mock.calls).toEqual([[["noor", "kit"]], [["kit"]]]);
  });
});

describe("inline", () => {
  const button = (name: string) => screen.getByRole("button", { name });

  it("is a button with the name, and becomes the field when it is pressed", async () => {
    render(<Picker inline defaultValue="noor" />);
    expect(screen.queryByRole("combobox")).toBeNull();
    await userEvent.click(button("Owner: Noor Salim"));
    expect(field()).toHaveFocus();
    expect(field()).toHaveAttribute("aria-expanded", "true");
    // The keys go on from who is chosen.
    expect(field()).toHaveAttribute("aria-activedescendant", option(/Noor Salim/).id);
    await userEvent.click(option(/Kit Marlow/));
    expect(button("Owner: Kit Marlow")).toHaveFocus();
  });

  it("goes back with Escape, and keeps the focus", async () => {
    render(<Picker inline />);
    await userEvent.click(button("Owner: Unassigned"));
    await userEvent.keyboard("{Escape}");
    expect(button("Owner: Unassigned")).toHaveFocus();
  });

  it("goes back when the field is left, and does not take the focus with it", async () => {
    render(<><Picker inline defaultValue="noor" /><button type="button">Next</button></>);
    await userEvent.click(button("Owner: Noor Salim"));
    await userEvent.click(button("Next"));
    expect(button("Owner: Noor Salim")).toBeInTheDocument();
    expect(button("Next")).toHaveFocus();
  });

  it("opens with the keyboard and does not send a form", async () => {
    const submit = vi.fn((e: React.FormEvent) => e.preventDefault());
    const { container } = render(<form onSubmit={submit}><Picker inline name="owner" defaultValue="noor" /></form>);
    expect(sent(container.querySelector("form")!)).toEqual(["noor"]);
    act(() => button("Owner: Noor Salim").focus());
    await userEvent.keyboard("{Enter}");
    expect(field()).toHaveFocus();
    await userEvent.keyboard("kit{Enter}");
    expect(button("Owner: Kit Marlow")).toHaveFocus();
    expect(sent(container.querySelector("form")!)).toEqual(["kit"]);
    expect(submit).not.toHaveBeenCalled();
  });

  it("Enter that is held down opens once and chooses once", async () => {
    const change = vi.fn();
    render(<Picker inline defaultValue="noor" onValueChange={change} />);
    // As a browser does: the key goes to what has the focus now. When it is prevented, a button is not pressed by it.
    const held = () => fireEvent.keyDown(document.activeElement!, { key: "Enter", repeat: true });
    act(() => button("Owner: Noor Salim").focus());
    await userEvent.keyboard("{Enter}");
    expect(held()).toBe(false);
    expect(field()).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("ada{Enter}");
    expect(held()).toBe(false);
    expect(button("Owner: Ada Quill")).toHaveFocus();
    expect(change.mock.calls).toEqual([["ada"]]);
  });

  it("stays the field while people are added, with `multiple`", async () => {
    render(
      <PeoplePicker inline multiple aria-label="Owner" defaultValue={["noor"]}>
        <PeopleGroup label="This project" people={members} />
      </PeoplePicker>,
    );
    await userEvent.click(button("Owner: Noor Salim"));
    await userEvent.click(option(/Kit Marlow/));
    expect(field()).toBeInTheDocument();
    await userEvent.click(button("Remove Noor Salim"));
    expect(field()).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(button("Owner: Kit Marlow")).toBeInTheDocument();
  });

  it("has the name when the groups are in a component of the client's own, from the first opening on", async () => {
    const Groups = () => <PeopleGroup label="This project" people={members} />;
    render(<PeoplePicker inline aria-label="Owner" defaultValue="kit"><Groups /></PeoplePicker>);
    await userEvent.click(button("Owner: kit"));
    await userEvent.keyboard("{Escape}");
    await userEvent.click(button("Owner: Kit Marlow"));
    await userEvent.click(option(/Noor Salim/));
    expect(button("Owner: Noor Salim")).toHaveFocus();
  });

  it("cannot be pressed when it is disabled", async () => {
    render(<Picker inline disabled />);
    expect(button("Owner: Unassigned")).toBeDisabled();
  });
});

describe("the element", () => {
  it("has its own name on it, takes the id of a Field, and no name of a part", async () => {
    const { container } = render(<Field label="Owner" htmlFor="owner"><Picker aria-label={undefined} id="owner" size="sm" className="w-40" /></Field>);
    expect(field()).toHaveAttribute("data-8gn1-people-picker");
    expect(field()).toHaveClass("control-sm", "w-40");
    expect(container.querySelector("[data-8gn1-combobox-input]")).toBeNull();
    await userEvent.click(field());
    expect(document.querySelectorAll("[data-8gn1-people-group]")).toHaveLength(2);
  });

  it("has its name on the button too", () => {
    render(<Picker inline />);
    expect(screen.getByRole("button")).toHaveAttribute("data-8gn1-people-picker");
    expect(screen.getByRole("button")).not.toHaveAttribute("data-8gn1-button");
  });

  it("inline, the button takes the client's other attributes, and a name from elsewhere with who is chosen", () => {
    render(<><span id="of">Owner</span><Picker inline id="o" defaultValue="noor" aria-label={undefined} aria-labelledby="of" aria-describedby="of" {...{ "data-test": "x" }} /></>);
    const button = screen.getByRole("button", { name: "Owner Noor Salim" });
    expect(button).toHaveAttribute("data-test", "x");
    expect(button).toHaveAttribute("id", "o");
    expect(button).toHaveAccessibleDescription("Owner");
  });

  it("knows its value's type", () => {
    const one = <PeoplePicker value="noor" onValueChange={(id: string | null) => id} />;
    const several = <PeoplePicker multiple value={["noor"]} onValueChange={(ids: string[]) => ids} />;
    // @ts-expect-error several people are a list
    const wrong = <PeoplePicker multiple value="noor" />;
    expect([one, several, wrong]).toHaveLength(3);
  });
});
